import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// GET /api/airports - List all airports (with search/query support)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";

    const airports = await prisma.airport.findMany({
      where: search ? {
        OR: [
          { name: { contains: search } },
          { city: { contains: search } },
          { iata_code: { contains: search } },
        ]
      } : {},
      orderBy: { name: "asc" }
    });

    return NextResponse.json(airports);
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil data bandara", error: error.message }, { status: 500 });
  }
}

// POST /api/airports - Create new airport (Admin only)
export async function POST(request: Request) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const { name, city, country, iata_code } = body;

    if (!name || !city || !country || !iata_code) {
      return NextResponse.json({ message: "Semua field wajib diisi." }, { status: 400 });
    }

    if (iata_code.length > 5) {
      return NextResponse.json({ message: "Kode IATA tidak boleh lebih dari 5 karakter." }, { status: 400 });
    }

    // Check unique IATA
    const existing = await prisma.airport.findUnique({
      where: { iata_code: iata_code.toUpperCase() }
    });

    if (existing) {
      return NextResponse.json({ message: `Bandara dengan kode IATA ${iata_code} sudah terdaftar.` }, { status: 400 });
    }

    const newAirport = await prisma.airport.create({
      data: {
        name,
        city,
        country,
        iata_code: iata_code.toUpperCase()
      }
    });

    return NextResponse.json({ message: "Bandara berhasil ditambahkan", airport: newAirport }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal menambahkan bandara", error: error.message }, { status: 500 });
  }
}
