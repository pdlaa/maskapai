import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// GET /api/airlines/[id] - Get airline detail
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const airlineId = parseInt(id);

    if (isNaN(airlineId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    const airline = await prisma.airline.findUnique({
      where: { id: airlineId }
    });

    if (!airline) {
      return NextResponse.json({ message: "Maskapai tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json(airline);
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil detail maskapai", error: error.message }, { status: 500 });
  }
}

// PUT /api/airlines/[id] - Update airline (Admin only)
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const airlineId = parseInt(id);
    const body = await request.json();
    const { name, code, logo, description, photos } = body;

    if (isNaN(airlineId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if airline exists
    const airline = await prisma.airline.findUnique({
      where: { id: airlineId }
    });

    if (!airline) {
      return NextResponse.json({ message: "Maskapai tidak ditemukan" }, { status: 404 });
    }

    // Prepare update data
    const data: any = {};
    if (name !== undefined) data.name = name;
    if (logo !== undefined) data.logo = logo;
    if (description !== undefined) data.description = description;
    if (photos !== undefined) data.photos = photos;

    if (code !== undefined) {
      const codeUpper = code.toUpperCase();
      // Check unique code
      const existing = await prisma.airline.findFirst({
        where: {
          code: codeUpper,
          NOT: { id: airlineId }
        }
      });
      if (existing) {
        return NextResponse.json({ message: `Kode maskapai ${codeUpper} sudah digunakan.` }, { status: 400 });
      }
      data.code = codeUpper;
    }

    const updated = await prisma.airline.update({
      where: { id: airlineId },
      data
    });

    return NextResponse.json({ message: "Maskapai berhasil diperbarui", airline: updated });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal memperbarui maskapai", error: error.message }, { status: 500 });
  }
}

// DELETE /api/airlines/[id] - Delete airline (Admin only)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const airlineId = parseInt(id);

    if (isNaN(airlineId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if airline exists
    const airline = await prisma.airline.findUnique({
      where: { id: airlineId }
    });

    if (!airline) {
      return NextResponse.json({ message: "Maskapai tidak ditemukan" }, { status: 404 });
    }

    // Delete airline (Cascading is set to Cascade on Airplane in Prisma, but Flight is restrict/cascade?
    // Let's check relation: flights has onDelete: Cascade. So it will delete related flights.
    // Airplanes has onDelete: Cascade.
    // Wait, let's look at schema.prisma:
    // airline             Airline  @relation(fields: [airline_id], references: [id], onDelete: Cascade)
    // flights             Flight[] (with onDelete: Cascade on Flight model relation)
    // Let's perform the delete.
    await prisma.airline.delete({
      where: { id: airlineId }
    });

    return NextResponse.json({ message: "Maskapai berhasil dihapus" });
  } catch (error: any) {
    if (error.code === "P2003") {
      return NextResponse.json({ 
        message: "Maskapai tidak dapat dihapus karena memiliki ketergantungan relasi aktif di database." 
      }, { status: 400 });
    }
    return NextResponse.json({ message: "Gagal menghapus maskapai", error: error.message }, { status: 500 });
  }
}
