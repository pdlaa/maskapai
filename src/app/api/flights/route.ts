import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// GET /api/flights - Search and list flights (Public search engine)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    
    const departureAirportId = searchParams.get("departure_airport_id");
    const arrivalAirportId = searchParams.get("arrival_airport_id");
    const dateStr = searchParams.get("date"); // YYYY-MM-DD
    const airlineId = searchParams.get("airline_id");

    const whereClause: any = {};

    if (departureAirportId) {
      whereClause.departure_airport_id = parseInt(departureAirportId);
    }
    if (arrivalAirportId) {
      whereClause.arrival_airport_id = parseInt(arrivalAirportId);
    }
    if (airlineId) {
      whereClause.airline_id = parseInt(airlineId);
    }

    if (dateStr) {
      const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
      const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);
      whereClause.departure_time = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const flights = await prisma.flight.findMany({
      where: whereClause,
      include: {
        airline: {
          select: { id: true, name: true, code: true, logo: true }
        },
        airplane: {
          select: { id: true, model: true, capacity: true }
        },
        departure_airport: true,
        arrival_airport: true,
      },
      orderBy: { departure_time: "asc" }
    });

    return NextResponse.json(flights);
  } catch (error: any) {
    return NextResponse.json({ message: "Gagal mengambil jadwal penerbangan", error: error.message }, { status: 500 });
  }
}

// POST /api/flights - Create flight schedule (Admin only)
export async function POST(request: Request) {
  const auth = await checkAuth(["admin"]);
  if (auth.response) return auth.response;

  try {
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
    } = body;

    // 1. Validation
    if (
      !airline_id ||
      !airplane_id ||
      !departure_airport_id ||
      !arrival_airport_id ||
      !flight_number ||
      !departure_time ||
      !arrival_time ||
      price === undefined
    ) {
      return NextResponse.json({ message: "Semua field wajib diisi." }, { status: 400 });
    }

    const parsedAirlineId = parseInt(airline_id);
    const parsedAirplaneId = parseInt(airplane_id);
    const parsedDepAirportId = parseInt(departure_airport_id);
    const parsedArrAirportId = parseInt(arrival_airport_id);
    const parsedPrice = parseFloat(price);

    if (
      isNaN(parsedAirlineId) ||
      isNaN(parsedAirplaneId) ||
      isNaN(parsedDepAirportId) ||
      isNaN(parsedArrAirportId) ||
      isNaN(parsedPrice)
    ) {
      return NextResponse.json({ message: "ID dan Price harus berupa angka valid." }, { status: 400 });
    }

    if (parsedDepAirportId === parsedArrAirportId) {
      return NextResponse.json({ message: "Bandara asal dan tujuan tidak boleh sama." }, { status: 400 });
    }

    const depTime = new Date(departure_time);
    const arrTime = new Date(arrival_time);

    if (isNaN(depTime.getTime()) || isNaN(arrTime.getTime())) {
      return NextResponse.json({ message: "Format tanggal tidak valid." }, { status: 400 });
    }

    if (depTime >= arrTime) {
      return NextResponse.json({ message: "Waktu keberangkatan harus sebelum waktu kedatangan." }, { status: 400 });
    }

    // 2. Verify airline and airplane relation
    const airplane = await prisma.airplane.findUnique({
      where: { id: parsedAirplaneId }
    });

    if (!airplane) {
      return NextResponse.json({ message: "Armada pesawat tidak ditemukan." }, { status: 400 });
    }

    if (airplane.airline_id !== parsedAirlineId) {
      return NextResponse.json({ message: "Pesawat yang dipilih bukan milik maskapai yang bersangkutan." }, { status: 400 });
    }

    // 3. Verify airports exist
    const depAirport = await prisma.airport.findUnique({ where: { id: parsedDepAirportId } });
    const arrAirport = await prisma.airport.findUnique({ where: { id: parsedArrAirportId } });

    if (!depAirport || !arrAirport) {
      return NextResponse.json({ message: "Bandara asal atau tujuan tidak terdaftar." }, { status: 400 });
    }

    // 4. Initial available seats is airplane capacity
    const newFlight = await prisma.flight.create({
      data: {
        airline_id: parsedAirlineId,
        airplane_id: parsedAirplaneId,
        departure_airport_id: parsedDepAirportId,
        arrival_airport_id: parsedArrAirportId,
        flight_number: flight_number.toUpperCase(),
        departure_time: depTime,
        arrival_time: arrTime,
        price: parsedPrice,
        available_seats: airplane.capacity, // Initialize to plane capacity
      }
    });

    return NextResponse.json({ message: "Jadwal penerbangan berhasil ditambahkan", flight: newFlight }, { status: 201 });
  } catch (error: any) {
    console.error("Creating flight error:", error);
    return NextResponse.json({ message: "Gagal membuat jadwal penerbangan", error: error.message }, { status: 500 });
  }
}
