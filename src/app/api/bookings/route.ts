import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// POST /api/bookings - Create a new booking
export async function POST(request: Request) {
  const auth = await checkAuth();
  if (auth.response) return auth.response;
  const userId = auth.user!.userId;

  try {
    const body = await request.json();
    const { flight_id, passengers } = body;

    // 1. Validasi input dasar
    if (!flight_id || !passengers || !Array.isArray(passengers) || passengers.length === 0) {
      return NextResponse.json(
        { message: "Flight ID dan manifest penumpang wajib diisi." },
        { status: 400 }
      );
    }

    const flightId = parseInt(flight_id);
    if (isNaN(flightId)) {
      return NextResponse.json(
        { message: "Flight ID harus berupa angka valid." },
        { status: 400 }
      );
    }

    // Validasi data setiap penumpang
    for (const p of passengers) {
      if (!p.full_name || !p.gender || !p.birth_date || !p.seat_number) {
        return NextResponse.json(
          { message: "Setiap penumpang wajib memiliki nama, gender, tgl lahir, dan nomor kursi." },
          { status: 400 }
        );
      }
    }

    // 2. Transaksi Database untuk mengunci pemesanan kursi
    const booking = await prisma.$transaction(async (tx) => {
      // Dapatkan data penerbangan
      const flight = await tx.flight.findUnique({
        where: { id: flightId },
        include: {
          airplane: true,
        },
      });

      if (!flight) {
        throw new Error("Jadwal penerbangan tidak ditemukan.");
      }

      if (flight.available_seats < passengers.length) {
        throw new Error("Kapasitas kursi penerbangan ini sudah penuh untuk jumlah penumpang yang diminta.");
      }

      // Validasi bahwa nomor kursi yang dipilih memang ada di pesawat ini
      const seatNumbers = passengers.map((p) => p.seat_number.toUpperCase());
      const validSeats = await tx.seat.findMany({
        where: {
          airplane_id: flight.airplane_id,
          seat_number: { in: seatNumbers },
        },
      });

      if (validSeats.length !== seatNumbers.length) {
        throw new Error("Satu atau beberapa nomor kursi yang Anda pilih tidak valid untuk pesawat ini.");
      }

      // Cegah Double Booking: Cari apakah ada kursi yang sudah dipesan untuk penerbangan ini
      const occupiedSeats = await tx.passenger.findMany({
        where: {
          seat_number: { in: seatNumbers },
          booking: {
            flight_id: flightId,
            status: { in: ["pending", "confirmed"] },
          },
        },
        select: {
          seat_number: true,
        },
      });

      if (occupiedSeats.length > 0) {
        const listStr = occupiedSeats.map((s) => s.seat_number).join(", ");
        throw new Error(`Kursi berikut sudah terisi: ${listStr}. Silakan pilih kursi lain.`);
      }

      // 3. Kalkulasi Harga Dinamis berdasarkan kelas kursi
      // Economy: Base Price
      // Business: Base Price + 50%
      // First: Base Price + 100%
      let totalAmount = 0;
      const seatClassMap = new Map(validSeats.map((s) => [s.seat_number, s.class]));

      for (const p of passengers) {
        const sClass = seatClassMap.get(p.seat_number.toUpperCase());
        const basePrice = Number(flight.price);
        let finalSeatPrice = basePrice;

        if (sClass === "first") {
          finalSeatPrice = basePrice * 2.0;
        } else if (sClass === "business") {
          finalSeatPrice = basePrice * 1.5;
        }

        totalAmount += finalSeatPrice;
      }

      // 4. Generate PNR booking code
      const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
      const bookingCode = `${flight.flight_number.replace(/\s+/g, "")}-${randomPart}`;

      // 5. Buat entri Booking dan Passengers
      const newBooking = await tx.booking.create({
        data: {
          user_id: userId,
          flight_id: flightId,
          booking_code: bookingCode,
          total_passengers: passengers.length,
          total_price: totalAmount,
          status: "pending",
          passengers: {
            create: passengers.map((p) => ({
              full_name: p.full_name,
              gender: p.gender,
              birth_date: new Date(p.birth_date),
              passport_number: p.passport_number || null,
              seat_number: p.seat_number.toUpperCase(),
            })),
          },
        },
        include: {
          passengers: true,
        },
      });

      // 6. Kurangi available_seats pada penerbangan
      await tx.flight.update({
        where: { id: flightId },
        data: {
          available_seats: {
            decrement: passengers.length,
          },
        },
      });

      return newBooking;
    });

    return NextResponse.json(
      { message: "Booking berhasil dibuat! Menunggu pembayaran.", booking },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Booking error:", error);
    return NextResponse.json(
      { message: error.message || "Gagal membuat reservasi tiket pesawat." },
      { status: 500 }
    );
  }
}
