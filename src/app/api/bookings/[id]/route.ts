import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// GET /api/bookings/[id] - Fetch detailed booking details
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await checkAuth();
  if (auth.response) return auth.response;
  const { userId, role } = auth.user!;

  try {
    const { id } = await params;
    const bookingId = parseInt(id);

    let booking;
    if (isNaN(bookingId)) {
      // Treat parameter as alphanumeric PNR booking_code
      booking = await prisma.booking.findUnique({
        where: { booking_code: id },
        include: {
          flight: {
            include: {
              airline: true,
              airplane: true,
              departure_airport: true,
              arrival_airport: true,
            },
          },
          passengers: true,
          payments: true,
        },
      });
    } else {
      booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
          flight: {
            include: {
              airline: true,
              airplane: true,
              departure_airport: true,
              arrival_airport: true,
            },
          },
          passengers: true,
          payments: true,
        },
      });
    }

    if (!booking) {
      return NextResponse.json({ message: "Pemesanan tidak ditemukan." }, { status: 404 });
    }

    // Role-based authorization: Customers can only see their own bookings.
    // Admin, staff, and manager can see any booking.
    if (role === "customer" && booking.user_id !== userId) {
      return NextResponse.json({ message: "Akses ditolak: Anda tidak memiliki akses ke pemesanan ini." }, { status: 403 });
    }

    return NextResponse.json(booking);
  } catch (error: any) {
    console.error("Fetch booking error:", error);
    return NextResponse.json(
      { message: "Gagal mengambil rincian data pemesanan.", error: error.message },
      { status: 500 }
    );
  }
}
