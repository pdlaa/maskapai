import prisma from "@/lib/prisma";
import Link from "next/link";

export const revalidate = 0; // Prevent caching to show live database stats

export default async function AdminDashboardPage() {
  // Fetch statistics directly on the server
  const stats = await prisma.$transaction(async (tx) => {
    const airports = await tx.airport.count();
    const airlines = await tx.airline.count();
    const airplanes = await tx.airplane.count();
    const flights = await tx.flight.count();
    return { airports, airlines, airplanes, flights };
  });

  // Get recent flights with relationships
  const recentFlights = await prisma.flight.findMany({
    take: 5,
    orderBy: { created_at: "desc" },
    include: {
      airline: { select: { name: true, code: true } },
      departure_airport: { select: { city: true, iata_code: true } },
      arrival_airport: { select: { city: true, iata_code: true } },
    },
  });

  return (
    <div className="space-y-8 font-sans">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white">Dashboard</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Ikhtisar cepat data master dan jadwal penerbangan aktif.
        </p>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Airport Stat */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-md backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-400">Total Bandara</span>
            <div className="rounded-lg bg-blue-500/10 p-2 text-blue-500">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-white">{stats.airports}</span>
            <span className="text-xs text-zinc-500 block mt-1">Titik bandara terdaftar</span>
          </div>
        </div>

        {/* Airline Stat */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-md backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-400">Total Maskapai</span>
            <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-500">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-white">{stats.airlines}</span>
            <span className="text-xs text-zinc-500 block mt-1">Perusahaan maskapai aktif</span>
          </div>
        </div>

        {/* Airplane Stat */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-md backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-400">Armada Pesawat</span>
            <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-500">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071a9 9 0 0112.16 0M12 4.25v2.5M4.22 19.78l1.06-1.06M18.72 19.78l-1.06-1.06M2.22 12.062h2.5M19.28 12.062h2.5" />
              </svg>
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-white">{stats.airplanes}</span>
            <span className="text-xs text-zinc-500 block mt-1">Unit pesawat dikonfigurasi</span>
          </div>
        </div>

        {/* Flight Stat */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-md backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-400">Jadwal Aktif</span>
            <div className="rounded-lg bg-purple-500/10 p-2 text-purple-500">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-white">{stats.flights}</span>
            <span className="text-xs text-zinc-500 block mt-1">Rute penerbangan terjadwal</span>
          </div>
        </div>
      </div>

      {/* Recent Flight Schedule Section */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/20 p-6 shadow-md">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Jadwal Penerbangan Terbaru</h3>
          <Link
            href="/admin/flights"
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
          >
            Lihat Semua Jadwal &rarr;
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-400">
            <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-500">
              <tr>
                <th scope="col" className="px-6 py-3 font-semibold">Nomor</th>
                <th scope="col" className="px-6 py-3 font-semibold">Maskapai</th>
                <th scope="col" className="px-6 py-3 font-semibold">Rute (Asal &rarr; Tujuan)</th>
                <th scope="col" className="px-6 py-3 font-semibold">Keberangkatan</th>
                <th scope="col" className="px-6 py-3 font-semibold">Harga</th>
                <th scope="col" className="px-6 py-3 font-semibold">Kursi Tersedia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {recentFlights.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-zinc-500">
                    Belum ada jadwal penerbangan aktif.
                  </td>
                </tr>
              ) : (
                recentFlights.map((flight) => (
                  <tr key={flight.id} className="hover:bg-zinc-900/20 transition-colors">
                    <td className="px-6 py-4 font-mono font-medium text-white">{flight.flight_number}</td>
                    <td className="px-6 py-4">{flight.airline.name}</td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-white">{flight.departure_airport.iata_code}</span> ({flight.departure_airport.city}) 
                      <span className="mx-2 text-zinc-600">&rarr;</span> 
                      <span className="font-semibold text-white">{flight.arrival_airport.iata_code}</span> ({flight.arrival_airport.city})
                    </td>
                    <td className="px-6 py-4 text-xs">
                      {new Date(flight.departure_time).toLocaleDateString("id-ID", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </td>
                    <td className="px-6 py-4 text-white font-medium">
                      Rp {new Intl.NumberFormat("id-ID").format(Number(flight.price))}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                        flight.available_seats > 10 
                          ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20"
                          : "bg-amber-500/10 text-amber-400 ring-amber-500/20"
                      }`}>
                        {flight.available_seats} kursi
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
