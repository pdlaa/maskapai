import prisma from "@/lib/prisma";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import BookingForm from "./booking-form";

export const revalidate = 0;

export default async function BookingPage({
  params,
}: {
  params: Promise<{ flightId: string }>;
}) {
  const { flightId } = await params;
  const parsedFlightId = parseInt(flightId);

  if (isNaN(parsedFlightId)) {
    redirect("/");
  }

  // 1. Verifikasi Login Pengguna
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) {
    redirect(`/login?redirect=/booking/${flightId}`);
  }

  const user = verifyToken(token);
  if (!user) {
    redirect(`/login?redirect=/booking/${flightId}`);
  }

  // 2. Ambil detail penerbangan
  const flight = await prisma.flight.findUnique({
    where: { id: parsedFlightId },
    include: {
      airline: true,
      airplane: true,
      departure_airport: true,
      arrival_airport: true,
    },
  });

  if (!flight) {
    redirect("/");
  }

  // 3. Ambil seluruh konfigurasi kursi pada pesawat yang bersangkutan
  const allSeats = await prisma.seat.findMany({
    where: { airplane_id: flight.airplane_id },
    orderBy: [
      { class: "asc" },
      { seat_number: "asc" },
    ],
  });

  // 4. Dapatkan daftar nomor kursi yang sudah di-booking (status pending atau confirmed)
  const occupiedPassengers = await prisma.passenger.findMany({
    where: {
      booking: {
        flight_id: parsedFlightId,
        status: { in: ["pending", "confirmed"] },
      },
    },
    select: {
      seat_number: true,
    },
  });

  const occupiedSeats = occupiedPassengers
    .map((p) => p.seat_number)
    .filter((s): s is string => !!s);

  return (
    <div className="min-h-screen bg-radial from-zinc-900 via-zinc-950 to-black text-zinc-100 py-12 px-6 sm:px-8">
      <main className="w-full max-w-4xl mx-auto">
        <BookingForm
          flight={JSON.parse(JSON.stringify(flight))}
          allSeats={JSON.parse(JSON.stringify(allSeats))}
          occupiedSeats={occupiedSeats}
          user={user}
        />
      </main>
    </div>
  );
}
