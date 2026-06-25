import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";
import { SeatClass } from "@prisma/client";

export const dynamic = "force-dynamic";

// GET /api/seats?airplane_id=X - Get all seats for an airplane
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const airplaneId = searchParams.get("airplane_id");

    if (!airplaneId) {
      return NextResponse.json({ message: "airplane_id wajib disertakan." }, { status: 400 });
    }

    const parsedAirplaneId = parseInt(airplaneId);
    if (isNaN(parsedAirplaneId)) {
      return NextResponse.json({ message: "airplane_id tidak valid." }, { status: 400 });
    }

    const seats = await prisma.seat.findMany({
      where: { airplane_id: parsedAirplaneId },
      orderBy: [
        { class: "asc" },
        { seat_number: "asc" }
      ]
    });

    return NextResponse.json(seats);
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil data kursi", error: error.message }, { status: 500 });
  }
}

// POST /api/seats - Batch configure/generate seats for an airplane (Admin only)
export async function POST(request: Request) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const { airplane_id, rowsCount, colsLetters, classMappings } = body;

    // Validation
    if (!airplane_id || !rowsCount || !colsLetters || !Array.isArray(colsLetters)) {
      return NextResponse.json({ 
        message: "Field (airplane_id, rowsCount, colsLetters) wajib diisi. colsLetters harus berupa array." 
      }, { status: 400 });
    }

    const parsedAirplaneId = parseInt(airplane_id);
    const parsedRowsCount = parseInt(rowsCount);

    if (isNaN(parsedAirplaneId) || isNaN(parsedRowsCount)) {
      return NextResponse.json({ message: "airplane_id dan rowsCount harus berupa angka." }, { status: 400 });
    }

    // Check if airplane exists
    const airplane = await prisma.airplane.findUnique({
      where: { id: parsedAirplaneId }
    });

    if (!airplane) {
      return NextResponse.json({ message: "Armada pesawat tidak ditemukan." }, { status: 400 });
    }

    // Generate seat numbers list based on rowCount and colsLetters
    // e.g. rowsCount = 10, colsLetters = ["A", "B", "C", "D"] -> seats: 1A, 1B, 1C, 1D, ..., 10A, 10B, 10C, 10D
    const seatsToCreate: { airplane_id: number; seat_number: string; class: SeatClass }[] = [];

    // Helper to determine class based on row number
    const getRowClass = (row: number): SeatClass => {
      if (Array.isArray(classMappings)) {
        for (const mapping of classMappings) {
          const start = parseInt(mapping.rowStart);
          const end = parseInt(mapping.rowEnd);
          if (row >= start && row <= end) {
            const mappedClass = mapping.class?.toLowerCase();
            if (mappedClass === "first") return SeatClass.first;
            if (mappedClass === "business") return SeatClass.business;
            return SeatClass.economy;
          }
        }
      }
      return SeatClass.economy; // Default
    };

    for (let r = 1; r <= parsedRowsCount; r++) {
      for (const col of colsLetters) {
        const seat_number = `${r}${col.toUpperCase()}`;
        const seatClass = getRowClass(r);
        seatsToCreate.push({
          airplane_id: parsedAirplaneId,
          seat_number,
          class: seatClass,
        });
      }
    }

    // Use transaction to delete existing seats and batch create new ones
    // This allows re-configuring seats without manually deleting first
    const result = await prisma.$transaction(async (tx) => {
      // 1. Delete all existing seats for this airplane
      await tx.seat.deleteMany({
        where: { airplane_id: parsedAirplaneId }
      });

      // 2. Batch create new seats
      // Since MySQL does not support createMany returning records or we want to be safe,
      // we can do a createMany if supported by provider or map individual creations.
      // Prisma on MySQL supports createMany.
      const createdCount = await tx.seat.createMany({
        data: seatsToCreate,
        skipDuplicates: true,
      });

      // 3. Update airplane capacity to match the newly generated seats count
      const finalCount = await tx.seat.count({
        where: { airplane_id: parsedAirplaneId }
      });

      await tx.airplane.update({
        where: { id: parsedAirplaneId },
        data: { capacity: finalCount }
      });

      return { count: finalCount };
    });

    return NextResponse.json({ 
      message: `Berhasil mengonfigurasi ${result.count} kursi untuk pesawat ini. Kapasitas pesawat disinkronkan.`, 
      seatsCount: result.count 
    });
  } catch (error: any) {
    console.error("Batch configuring seats error:", error);
    return NextResponse.json({ message: "Gagal mengonfigurasi kursi", error: error.message }, { status: 500 });
  }
}
