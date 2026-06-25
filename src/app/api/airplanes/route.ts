import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// GET /api/airplanes - List all airplanes
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const airlineId = searchParams.get("airline_id");

    const whereClause: any = {};
    if (airlineId) {
      whereClause.airline_id = parseInt(airlineId);
    }
    if (search) {
      whereClause.OR = [
        { model: { contains: search } },
        { registration_number: { contains: search } },
      ];
    }

    const airplanes = await prisma.airplane.findMany({
      where: whereClause,
      include: {
        airline: {
          select: { id: true, name: true, code: true }
        }
      },
      orderBy: { model: "asc" }
    });

    return NextResponse.json(airplanes);
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil data armada pesawat", error: error.message }, { status: 500 });
  }
}

// POST /api/airplanes - Create new airplane (Admin only)
export async function POST(request: Request) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const { airline_id, model, registration_number, capacity, description, photos } = body;

    if (!airline_id || !model || !registration_number || capacity === undefined) {
      return NextResponse.json({ message: "Semua field (airline_id, model, registration_number, capacity) wajib diisi." }, { status: 400 });
    }

    const parsedAirlineId = parseInt(airline_id);
    const parsedCapacity = parseInt(capacity);

    if (isNaN(parsedAirlineId) || isNaN(parsedCapacity)) {
      return NextResponse.json({ message: "airline_id dan capacity harus berupa angka." }, { status: 400 });
    }

    // Check if airline exists
    const airline = await prisma.airline.findUnique({
      where: { id: parsedAirlineId }
    });

    if (!airline) {
      return NextResponse.json({ message: "Maskapai tidak ditemukan." }, { status: 400 });
    }

    // Check unique registration number
    const existing = await prisma.airplane.findUnique({
      where: { registration_number: registration_number.toUpperCase() }
    });

    if (existing) {
      return NextResponse.json({ message: `Pesawat dengan nomor registrasi ${registration_number} sudah terdaftar.` }, { status: 400 });
    }

    const newAirplane = await prisma.airplane.create({
      data: {
        airline_id: parsedAirlineId,
        model,
        registration_number: registration_number.toUpperCase(),
        capacity: parsedCapacity,
        description: description || null,
        photos: photos || null,
      }
    });

    return NextResponse.json({ message: "Armada pesawat berhasil ditambahkan", airplane: newAirplane }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal menambahkan armada pesawat", error: error.message }, { status: 500 });
  }
}
