import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import crypto from "crypto";
import { sendTicketEmail } from "@/lib/mailer";

export const dynamic = "force-dynamic";

// POST /api/payments/webhook - Handles status updates from Midtrans sandbox
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      order_id,
      transaction_status,
      fraud_status,
      signature_key,
      gross_amount,
      status_code,
      is_mock,
    } = body;

    if (!order_id || !transaction_status) {
      return NextResponse.json({ message: "Payload tidak lengkap." }, { status: 400 });
    }

    // 1. Ekstrak booking_code dari order_id (Format: BOOK-{booking_code}-{timestamp})
    const parts = order_id.split("-");
    // PNR code bisa mengandung tanda hubung (misal: GA-402-XXXXXX)
    // Sisa elemen setelah bagian 'BOOK' dan sebelum timestamp adalah booking_code
    const bookingCode = parts.slice(1, -1).join("-");

    const booking = await prisma.booking.findUnique({
      where: { booking_code: bookingCode },
      include: {
        user: true,
        passengers: true,
        flight: {
          include: {
            airline: true,
            departure_airport: true,
            arrival_airport: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ message: `Booking dengan kode PNR ${bookingCode} tidak ditemukan.` }, { status: 404 });
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY || "";

    // 2. Validasi Signature Key (Hanya jika bukan mock/simulated dan kunci server valid)
    if (!is_mock && serverKey && !serverKey.includes("placeholder")) {
      const computedSignature = crypto
        .createHash("sha512")
        .update(order_id + status_code + gross_amount + serverKey)
        .digest("hex");

      if (signature_key !== computedSignature) {
        console.error("Signature key validation failed.");
        return NextResponse.json({ message: "Verifikasi Signature Key gagal." }, { status: 403 });
      }
    }

    // 3. Tentukan hasil status pembayaran
    const isSuccess =
      transaction_status === "settlement" ||
      (transaction_status === "capture" && fraud_status === "accept");

    const isFailed =
      transaction_status === "deny" ||
      transaction_status === "cancel" ||
      transaction_status === "expire";

    // 4. Update data secara transaksional
    await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { booking_id: booking.id },
      });

      if (isSuccess) {
        // Konfirmasi booking
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: "confirmed" },
        });

        // Update status pembayaran menjadi lunas
        if (payment) {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              payment_status: "paid",
              payment_method: body.payment_type || payment.payment_method,
            },
          });
        }
      } else if (isFailed) {
        // Jika status booking belum dibatalkan, batalkan booking dan kembalikan kursi penerbangan
        const currentBooking = await tx.booking.findUnique({
          where: { id: booking.id },
        });

        if (currentBooking && currentBooking.status !== "cancelled") {
          await tx.booking.update({
            where: { id: booking.id },
            data: { status: "cancelled" },
          });

          await tx.flight.update({
            where: { id: booking.flight_id },
            data: {
              available_seats: {
                increment: booking.total_passengers,
              },
            },
          });
        }

        if (payment) {
          await tx.payment.update({
            where: { id: payment.id },
            data: { payment_status: "failed" },
          });
        }
      }
    });

    // 5. Kirim email E-Ticket jika pembayaran berhasil dikonfirmasi
    if (isSuccess) {
      try {
        console.log(`Mengirim E-Ticket untuk kode booking: ${bookingCode}`);
        await sendTicketEmail(booking.user.email, booking.user.name, booking);
      } catch (mailErr) {
        console.error("Gagal mengirim email E-Ticket ke customer:", mailErr);
      }
    }

    return NextResponse.json({ message: "Webhook pembayaran berhasil diproses." }, { status: 200 });
  } catch (error: any) {
    console.error("Payment webhook error:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan internal saat memproses notifikasi pembayaran.", error: error.message },
      { status: 500 }
    );
  }
}
