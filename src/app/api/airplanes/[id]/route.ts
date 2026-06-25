import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// GET /api/airplanes/[id] - Get airplane detail with airline details and seat counts
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const airplaneId = parseInt(id);

    if (isNaN(airplaneId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    const airplane = await prisma.airplane.findUnique({
      where: { id: airplaneId },
      include: {
        airline: true,
        seats: true,
        _count: {
          select: { flights: true, seats: true }
        }
      }
    });

    if (!airplane) {
      return NextResponse.json({ message: "Armada pesawat tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json(airplane);
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil detail pesawat", error: error.message }, { status: 500 });
  }
}

// PUT /api/airplanes/[id] - Update airplane (Admin only)
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const airplaneId = parseInt(id);
    const body = await request.json();
    const { airline_id, model, registration_number, capacity, description, photos } = body;

    if (isNaN(airplaneId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if airplane exists
    const airplane = await prisma.airplane.findUnique({
      where: { id: airplaneId }
    });

    if (!airplane) {
      return NextResponse.json({ message: "Armada pesawat tidak ditemukan" }, { status: 404 });
    }

    // Prepare update data
    const data: any = {};
    if (model !== undefined) data.model = model;
    if (description !== undefined) data.description = description;
    if (photos !== undefined) data.photos = photos;

    if (capacity !== undefined) {
      const parsedCapacity = parseInt(capacity);
      if (isNaN(parsedCapacity)) {
        return NextResponse.json({ message: "Kapasitas harus berupa angka." }, { status: 400 });
      }
      data.capacity = parsedCapacity;
    }

    if (airline_id !== undefined) {
      const parsedAirlineId = parseInt(airline_id);
      if (isNaN(parsedAirlineId)) {
        return NextResponse.json({ message: "airline_id harus berupa angka." }, { status: 400 });
      }
      // Check if airline exists
      const airlineExists = await prisma.airline.findUnique({
        where: { id: parsedAirlineId }
      });
      if (!airlineExists) {
        return NextResponse.json({ message: "Maskapai tidak ditemukan." }, { status: 400 });
      }
      data.airline_id = parsedAirlineId;
    }

    if (registration_number !== undefined) {
      const regUpper = registration_number.toUpperCase();
      // Check unique registration_number
      const existing = await prisma.airplane.findFirst({
        where: {
          registration_number: regUpper,
          NOT: { id: airplaneId }
        }
      });
      if (existing) {
        return NextResponse.json({ message: `Nomor registrasi ${regUpper} sudah terdaftar pada pesawat lain.` }, { status: 400 });
      }
      data.registration_number = regUpper;
    }

    const updated = await prisma.airplane.update({
      where: { id: airplaneId },
      data
    });

    return NextResponse.json({ message: "Pesawat berhasil diperbarui", airplane: updated });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal memperbarui pesawat", error: error.message }, { status: 500 });
  }
}

// DELETE /api/airplanes/[id] - Delete airplane (Admin only)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const airplaneId = parseInt(id);

    if (isNaN(airplaneId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if airplane exists
    const airplane = await prisma.airplane.findUnique({
      where: { id: airplaneId }
    });

    if (!airplane) {
      return NextResponse.json({ message: "Armada pesawat tidak ditemukan" }, { status: 404 });
    }

    await prisma.airplane.delete({
      where: { id: airplaneId }
    });

    return NextResponse.json({ message: "Armada pesawat berhasil dihapus" });
  } catch (error: any) {
    if (error.code === "P2003") {
      return NextResponse.json({ 
        message: "Pesawat tidak dapat dihapus karena memiliki ketergantungan relasi aktif (misalnya jadwal penerbangan aktif) di database." 
      }, { status: 400 });
    }
    return NextResponse.json({ message: "Gagal menghapus pesawat", error: error.message }, { status: 500 });
  }
}
