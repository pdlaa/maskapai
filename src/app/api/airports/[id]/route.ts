import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// GET /api/airports/[id] - Get airport detail
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const airportId = parseInt(id);

    if (isNaN(airportId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    const airport = await prisma.airport.findUnique({
      where: { id: airportId }
    });

    if (!airport) {
      return NextResponse.json({ message: "Bandara tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json(airport);
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil detail bandara", error: error.message }, { status: 500 });
  }
}

// PUT /api/airports/[id] - Update airport (Admin only)
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const airportId = parseInt(id);
    const body = await request.json();
    const { name, city, country, iata_code } = body;

    if (isNaN(airportId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if airport exists
    const airport = await prisma.airport.findUnique({
      where: { id: airportId }
    });

    if (!airport) {
      return NextResponse.json({ message: "Bandara tidak ditemukan" }, { status: 404 });
    }

    // Prepare update data
    const data: any = {};
    if (name) data.name = name;
    if (city) data.city = city;
    if (country) data.country = country;
    
    if (iata_code) {
      const codeUpper = iata_code.toUpperCase();
      if (codeUpper.length > 5) {
        return NextResponse.json({ message: "Kode IATA tidak boleh lebih dari 5 karakter." }, { status: 400 });
      }
      
      // Check unique IATA (excluding current airport)
      const existing = await prisma.airport.findFirst({
        where: {
          iata_code: codeUpper,
          NOT: { id: airportId }
        }
      });
      if (existing) {
        return NextResponse.json({ message: `Kode IATA ${codeUpper} sudah digunakan oleh bandara lain.` }, { status: 400 });
      }
      data.iata_code = codeUpper;
    }

    const updated = await prisma.airport.update({
      where: { id: airportId },
      data
    });

    return NextResponse.json({ message: "Bandara berhasil diperbarui", airport: updated });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal memperbarui bandara", error: error.message }, { status: 500 });
  }
}

// DELETE /api/airports/[id] - Delete airport (Admin only)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const airportId = parseInt(id);

    if (isNaN(airportId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if airport exists
    const airport = await prisma.airport.findUnique({
      where: { id: airportId }
    });

    if (!airport) {
      return NextResponse.json({ message: "Bandara tidak ditemukan" }, { status: 404 });
    }

    // Try deleting
    await prisma.airport.delete({
      where: { id: airportId }
    });

    return NextResponse.json({ message: "Bandara berhasil dihapus" });
  } catch (error: any) {
    // Gracefully handle foreign key constraint violation (Restricted delete)
    if (error.code === "P2003") {
      return NextResponse.json({ 
        message: "Bandara tidak dapat dihapus karena sedang digunakan dalam jadwal penerbangan aktif." 
      }, { status: 400 });
    }
    return NextResponse.json({ message: "Gagal menghapus bandara", error: error.message }, { status: 500 });
  }
}
