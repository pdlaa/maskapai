import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// GET /api/airlines - List all airlines
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";

    const airlines = await prisma.airline.findMany({
      where: search ? {
        OR: [
          { name: { contains: search } },
          { code: { contains: search } },
        ]
      } : {},
      orderBy: { name: "asc" }
    });

    return NextResponse.json(airlines);
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil data maskapai", error: error.message }, { status: 500 });
  }
}

// POST /api/airlines - Create new airline (Admin only)
export async function POST(request: Request) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const { name, code, logo, description, photos } = body;

    if (!name || !code) {
      return NextResponse.json({ message: "Nama dan kode maskapai wajib diisi." }, { status: 400 });
    }

    // Check unique code
    const existing = await prisma.airline.findUnique({
      where: { code: code.toUpperCase() }
    });

    if (existing) {
      return NextResponse.json({ message: `Maskapai dengan kode ${code} sudah terdaftar.` }, { status: 400 });
    }

    const newAirline = await prisma.airline.create({
      data: {
        name,
        code: code.toUpperCase(),
        logo: logo || null,
        description: description || null,
        photos: photos || null,
      }
    });

    return NextResponse.json({ message: "Maskapai berhasil ditambahkan", airline: newAirline }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal menambahkan maskapai", error: error.message }, { status: 500 });
  }
}
