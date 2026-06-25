import prisma from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import FlightSearch from "./flight-search";

export const revalidate = 0; // Disable server-side caching to show dynamic session/flights

export default async function Home() {
  // 1. Get airports directly on the server
  const airports = await prisma.airport.findMany({
    orderBy: { city: "asc" }
  });

  // 2. Fetch user details from cookie
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  let userPayload = null;

  if (token) {
    userPayload = verifyToken(token);
  }

  return (
    <div className="flex min-h-screen flex-col bg-radial from-zinc-900 via-zinc-950 to-black text-zinc-100 py-12 px-6 sm:px-8">
      <main className="flex-1 w-full max-w-4xl mx-auto flex flex-col justify-start">
        {/* Main interactive Flight Search Component */}
        <FlightSearch airports={airports} user={userPayload} />
      </main>

      <footer className="w-full max-w-4xl mx-auto border-t border-zinc-800/80 pt-6 mt-16 text-center text-xs text-zinc-600">
        <p>&copy; 2026 Maskapai Flight Booking System. Hak Cipta Dilindungi.</p>
        <p className="mt-1 font-mono text-[10px] text-zinc-700">Next.js 16 • Tailwind CSS v4 • MySQL • Prisma</p>
      </footer>
    </div>
  );
}
