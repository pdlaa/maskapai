import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";
import { SeatClass } from "@prisma/client";

export const dynamic = "force-dynamic";

// GET /api/seats/[id] - Get seat details
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const seatId = parseInt(id);

    if (isNaN(seatId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    const seat = await prisma.seat.findUnique({
      where: { id: seatId },
      include: { airplane: true }
    });

    if (!seat) {
      return NextResponse.json({ message: "Kursi tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json(seat);
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil data kursi", error: error.message }, { status: 500 });
  }
}

// PUT /api/seats/[id] - Update individual seat class or seat number (Admin only)
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const seatId = parseInt(id);
    const body = await request.json();
    const { seat_number, class: seatClass } = body;

    if (isNaN(seatId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if seat exists
    const seat = await prisma.seat.findUnique({
      where: { id: seatId }
    });

    if (!seat) {
      return NextResponse.json({ message: "Kursi tidak ditemukan" }, { status: 404 });
    }

    const data: any = {};
    if (seat_number) data.seat_number = seat_number;
    
    if (seatClass) {
      const lowerClass = seatClass.toLowerCase();
      if (lowerClass === "first") data.class = SeatClass.first;
      else if (lowerClass === "business") data.class = SeatClass.business;
      else data.class = SeatClass.economy;
    }

    // Check unique constraint [airplane_id, seat_number] if seat_number is changing
    if (seat_number && seat_number !== seat.seat_number) {
      const existing = await prisma.seat.findFirst({
        where: {
          airplane_id: seat.airplane_id,
          seat_number: seat_number,
          NOT: { id: seatId }
        }
      });
      if (existing) {
        return NextResponse.json({ message: `Nomor kursi ${seat_number} sudah ada di pesawat ini.` }, { status: 400 });
      }
    }

    const updated = await prisma.seat.update({
      where: { id: seatId },
      data
    });

    return NextResponse.json({ message: "Kursi berhasil diperbarui", seat: updated });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal memperbarui kursi", error: error.message }, { status: 500 });
  }
}

// DELETE /api/seats/[id] - Delete individual seat (Admin only)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const seatId = parseInt(id);

    if (isNaN(seatId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if seat exists
    const seat = await prisma.seat.findUnique({
      where: { id: seatId }
    });

    if (!seat) {
      return NextResponse.json({ message: "Kursi tidak ditemukan" }, { status: 404 });
    }

    // Delete seat and sync airplane capacity
    await prisma.$transaction(async (tx) => {
      await tx.seat.delete({
        where: { id: seatId }
      });

      // Update airplane capacity
      const count = await tx.seat.count({
        where: { airplane_id: seat.airplane_id }
      });

      await tx.airplane.update({
        where: { id: seat.airplane_id },
        data: { capacity: count }
      });
    });

    return NextResponse.json({ message: "Kursi berhasil dihapus dan kapasitas pesawat disinkronkan." });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal menghapus kursi", error: error.message }, { status: 500 });
  }
}
