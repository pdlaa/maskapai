import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkAuth } from "@/lib/auth-helper";

export const dynamic = "force-dynamic";

// POST /api/payments/checkout - Generate Midtrans Snap token or simulated URL
export async function POST(request: Request) {
  const auth = await checkAuth();
  if (auth.response) return auth.response;
  const userId = auth.user!.userId;

  try {
    const body = await request.json();
    const { booking_id } = body;

    if (!booking_id) {
      return NextResponse.json({ message: "booking_id wajib disertakan." }, { status: 400 });
    }

    const bookingId = parseInt(booking_id);
    if (isNaN(bookingId)) {
      return NextResponse.json({ message: "booking_id tidak valid." }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        user: true,
        flight: {
          include: {
            airline: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ message: "Booking tidak ditemukan." }, { status: 404 });
    }

    // Hanya perbolehkan booking miliknya sendiri (kecuali admin/staff/manager)
    if (auth.user!.role === "customer" && booking.user_id !== userId) {
      return NextResponse.json({ message: "Akses ditolak: Anda tidak memiliki akses ke pemesanan ini." }, { status: 403 });
    }

    if (booking.status !== "pending") {
      return NextResponse.json(
        { message: `Transaksi tidak dapat dilanjutkan karena status pemesanan sudah ${booking.status}.` },
        { status: 400 }
      );
    }

    const orderId = `BOOK-${booking.booking_code}-${Date.now()}`;
    const grossAmount = Math.round(Number(booking.total_price));

    const serverKey = process.env.MIDTRANS_SERVER_KEY || "";

    // 1. MOCK MODE: Jika server key kosong atau placeholder
    if (!serverKey || serverKey.includes("placeholder")) {
      console.warn("Midtrans Server Key tidak terdeteksi. Berjalan dalam Mock Mode.");

      // Cek apakah data pembayaran sudah ada sebelumnya, jika ya, perbarui, jika belum, buat baru
      const existingPayment = await prisma.payment.findFirst({
        where: { booking_id: booking.id }
      });

      if (existingPayment) {
        await prisma.payment.update({
          where: { id: existingPayment.id },
          data: {
            transaction_code: orderId,
            amount: booking.total_price,
            payment_status: "pending"
          }
        });
      } else {
        await prisma.payment.create({
          data: {
            booking_id: booking.id,
            payment_method: "Midtrans Snap (Mock)",
            amount: booking.total_price,
            payment_status: "pending",
            transaction_code: orderId,
          },
        });
      }

      return NextResponse.json({
        token: `mock-token-${booking.booking_code}-${Date.now()}`,
        redirect_url: `/payments/mock-checkout?order_id=${orderId}&amount=${grossAmount}&booking_id=${booking.id}`,
        isMock: true,
      });
    }

    // 2. REAL MODE: Integrasi Midtrans Sandbox
    const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
    const response = await fetch("https://app.sandbox.midtrans.com/snap/v1/transactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: grossAmount,
        },
        credit_card: {
          secure: true,
        },
        customer_details: {
          first_name: booking.user.name,
          email: booking.user.email,
        },
        item_details: [
          {
            id: booking.flight.flight_number,
            price: grossAmount,
            quantity: 1,
            name: `Tiket Pesawat ${booking.flight.flight_number} (${booking.total_passengers} Pax)`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gagal menghubungi Midtrans Snap API: ${errText}`);
    }

    const snapResult = await response.json();

    // Catat data pembayaran pending ke database
    const existingPayment = await prisma.payment.findFirst({
      where: { booking_id: booking.id }
    });

    if (existingPayment) {
      await prisma.payment.update({
        where: { id: existingPayment.id },
        data: {
          transaction_code: orderId,
          amount: booking.total_price,
          payment_status: "pending"
        }
      });
    } else {
      await prisma.payment.create({
        data: {
          booking_id: booking.id,
          payment_method: "Midtrans Snap",
          amount: booking.total_price,
          payment_status: "pending",
          transaction_code: orderId,
        },
      });
    }

    return NextResponse.json({
      token: snapResult.token,
      redirect_url: snapResult.redirect_url,
      isMock: false,
    });
  } catch (error: any) {
    console.error("Checkout payment error:", error);
    return NextResponse.json(
      { message: "Gagal memproses checkout pembayaran.", error: error.message },
      { status: 500 }
    );
  }
}
