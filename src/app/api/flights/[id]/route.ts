import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// GET /api/flights/[id] - Get flight detail + occupied seats + optional staff manifest
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const flightId = parseInt(id);

    if (isNaN(flightId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // 1. Fetch flight details
    const flight = await prisma.flight.findUnique({
      where: { id: flightId },
      include: {
        airline: true,
        airplane: {
          include: {
            seats: {
              orderBy: { seat_number: "asc" }
            }
          }
        },
        departure_airport: true,
        arrival_airport: true,
      }
    });

    if (!flight) {
      return NextResponse.json({ message: "Jadwal penerbangan tidak ditemukan" }, { status: 404 });
    }

    // 2. Fetch occupied seats (passengers on bookings that are NOT cancelled)
    const occupiedPassengers = await prisma.passenger.findMany({
      where: {
        booking: {
          flight_id: flightId,
          status: { in: ["pending", "confirmed"] } // Block both pending and confirmed seats
        },
        seat_number: { not: null }
      },
      select: {
        seat_number: true
      }
    });

    const occupiedSeats = occupiedPassengers
      .map(p => p.seat_number)
      .filter((seat): seat is string => seat !== null);

    // 3. Optional: If user is admin or staff, include full passenger manifest
    let manifest: any[] = [];
    const auth = await checkAuth(["admin", "staff"]);
    const isStaffOrAdmin = !auth.response; // If no response, auth is successful

    if (isStaffOrAdmin) {
      manifest = await prisma.passenger.findMany({
        where: {
          booking: {
            flight_id: flightId
          }
        },
        include: {
          booking: {
            select: {
              booking_code: true,
              status: true,
              user: {
                select: { name: true, email: true }
              }
            }
          }
        }
      });
    }

    return NextResponse.json({
      flight,
      occupiedSeats,
      manifest: isStaffOrAdmin ? manifest : undefined
    });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil detail penerbangan", error: error.message }, { status: 500 });
  }
}

// PUT /api/flights/[id] - Update flight (Admin/Staff only)
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin", "staff"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const flightId = parseInt(id);
    const body = await request.json();
    const {
      airline_id,
      airplane_id,
      departure_airport_id,
      arrival_airport_id,
      flight_number,
      departure_time,
      arrival_time,
      price,
      available_seats
    } = body;

    if (isNaN(flightId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if flight exists
    const flight = await prisma.flight.findUnique({
      where: { id: flightId }
    });

    if (!flight) {
      return NextResponse.json({ message: "Jadwal penerbangan tidak ditemukan" }, { status: 404 });
    }

    const data: any = {};
    if (flight_number) data.flight_number = flight_number.toUpperCase();
    if (price !== undefined) data.price = parseFloat(price);
    if (available_seats !== undefined) data.available_seats = parseInt(available_seats);

    if (departure_time) data.departure_time = new Date(departure_time);
    if (arrival_time) data.arrival_time = new Date(arrival_time);

    // Validate times if both or either updated
    const finalDepTime = data.departure_time || flight.departure_time;
    const finalArrTime = data.arrival_time || flight.arrival_time;
    if (finalDepTime >= finalArrTime) {
      return NextResponse.json({ message: "Waktu keberangkatan harus sebelum waktu kedatangan." }, { status: 400 });
    }

    if (airline_id !== undefined) data.airline_id = parseInt(airline_id);
    if (airplane_id !== undefined) data.airplane_id = parseInt(airplane_id);
    if (departure_airport_id !== undefined) data.departure_airport_id = parseInt(departure_airport_id);
    if (arrival_airport_id !== undefined) data.arrival_airport_id = parseInt(arrival_airport_id);

    // If changing plane or airline, run validation
    if (data.airplane_id || data.airline_id) {
      const planeId = data.airplane_id || flight.airplane_id;
      const airId = data.airline_id || flight.airline_id;

      const airplane = await prisma.airplane.findUnique({ where: { id: planeId } });
      if (!airplane) {
        return NextResponse.json({ message: "Pesawat tidak ditemukan." }, { status: 400 });
      }
      if (airplane.airline_id !== airId) {
        return NextResponse.json({ message: "Pesawat yang dipilih bukan milik maskapai yang bersangkutan." }, { status: 400 });
      }
    }

    // Verify airports if changed
    if (data.departure_airport_id || data.arrival_airport_id) {
      const depId = data.departure_airport_id || flight.departure_airport_id;
      const arrId = data.arrival_airport_id || flight.arrival_airport_id;
      if (depId === arrId) {
        return NextResponse.json({ message: "Bandara asal dan tujuan tidak boleh sama." }, { status: 400 });
      }

      const depAirport = await prisma.airport.findUnique({ where: { id: depId } });
      const arrAirport = await prisma.airport.findUnique({ where: { id: arrId } });
      if (!depAirport || !arrAirport) {
        return NextResponse.json({ message: "Bandara asal atau tujuan tidak terdaftar." }, { status: 400 });
      }
    }

    const updated = await prisma.flight.update({
      where: { id: flightId },
      data
    });

    return NextResponse.json({ message: "Jadwal penerbangan berhasil diperbarui", flight: updated });
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal memperbarui jadwal penerbangan", error: error.message }, { status: 500 });
  }
}

// DELETE /api/flights/[id] - Delete flight (Admin only)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const flightId = parseInt(id);

    if (isNaN(flightId)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    // Check if flight exists
    const flight = await prisma.flight.findUnique({
      where: { id: flightId }
    });

    if (!flight) {
      return NextResponse.json({ message: "Jadwal penerbangan tidak ditemukan" }, { status: 404 });
    }

    await prisma.flight.delete({
      where: { id: flightId }
    });

    return NextResponse.json({ message: "Jadwal penerbangan berhasil dihapus" });
  } catch (error: any) {
    if (error.code === "P2003") {
      return NextResponse.json({ 
        message: "Jadwal penerbangan tidak dapat dihapus karena memiliki ketergantungan relasi aktif (misalnya ada pemesanan tiket) di database." 
      }, { status: 400 });
    }
    return NextResponse.json({ message: "Gagal menghapus penerbangan", error: error.message }, { status: 500 });
  }
}
