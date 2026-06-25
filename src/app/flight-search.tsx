"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Airport {
  id: number;
  name: string;
  city: string;
  country: string;
  iata_code: string;
}

interface Airline {
  id: number;
  name: string;
  code: string;
  logo: string | null;
}

interface Airplane {
  id: number;
  model: string;
  capacity: number;
}

interface Flight {
  id: number;
  flight_number: string;
  departure_time: string;
  arrival_time: string;
  price: string;
  available_seats: number;
  airline: Airline;
  airplane: Airplane;
  departure_airport: Airport;
  arrival_airport: Airport;
}

interface FlightSearchProps {
  airports: Airport[];
  user: any;
}

export default function FlightSearch({ airports, user }: FlightSearchProps) {
  const router = useRouter();
  const [depAirportId, setDepAirportId] = useState("");
  const [arrAirportId, setArrAirportId] = useState("");
  const [date, setDate] = useState("");
  const [flights, setFlights] = useState<Flight[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSearched(true);

    if (!depAirportId || !arrAirportId) {
      setError("Silakan pilih bandara asal dan tujuan.");
      return;
    }

    if (depAirportId === arrAirportId) {
      setError("Bandara asal dan tujuan tidak boleh sama.");
      return;
    }

    setLoading(true);

    try {
      let url = `/api/flights?departure_airport_id=${depAirportId}&arrival_airport_id=${arrAirportId}`;
      if (date) {
        url += `&date=${date}`;
      }

      const response = await fetch(url);
      if (!response.ok) throw new Error("Gagal melakukan pencarian jadwal penerbangan.");

      const data = await response.json();
      setFlights(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = (flightId: number) => {
    if (!user) {
      // Redirect to login if not authenticated
      router.push(`/login?redirect=/booking/${flightId}`);
    } else {
      router.push(`/booking/${flightId}`);
    }
  };

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok) {
        router.refresh();
      }
    } catch (err) {
      console.error("Gagal logout:", err);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 font-sans">
      {/* Navbar */}
      <nav className="flex items-center justify-between py-4 px-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 backdrop-blur-md shadow-lg">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold text-base shadow-lg">
            M
          </div>
          <span className="font-bold text-white text-base">Maskapai Flight</span>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex flex-col text-right hidden sm:flex">
                <span className="text-sm font-medium text-white">{user.name}</span>
                <span className="text-[10px] text-zinc-500 uppercase tracking-wider">{user.role}</span>
              </div>
              {user.role === "admin" || user.role === "staff" ? (
                <button
                  onClick={() => router.push("/admin")}
                  className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 transition-colors"
                >
                  Admin Panel
                </button>
              ) : null}
              <button
                onClick={handleLogout}
                className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
              >
                Keluar
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push("/login")}
                className="rounded-lg bg-zinc-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 transition-colors"
              >
                Masuk
              </button>
              <button
                onClick={() => router.push("/register")}
                className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition-colors shadow-md shadow-blue-500/10"
              >
                Daftar
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <div className="text-center py-6 space-y-3">
        <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300">
          Temukan Destinasi Impian Anda
        </h2>
        <p className="text-zinc-400 max-w-xl mx-auto text-sm sm:text-base">
          Cari tiket pesawat dengan harga terbaik, pemilihan kursi interaktif, dan verifikasi instan.
        </p>
      </div>

      {/* Search Widget */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 shadow-2xl backdrop-blur-md">
        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400 mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSearch} className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Kota Asal (Origin)
              </label>
              <select
                value={depAirportId}
                onChange={(e) => setDepAirportId(e.target.value)}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2.5 text-white text-sm focus:outline-hidden"
              >
                <option value="">Pilih Bandara Asal</option>
                {airports.map((airport) => (
                  <option key={airport.id} value={airport.id.toString()}>
                    {airport.city} ({airport.iata_code}) - {airport.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Kota Tujuan (Destination)
              </label>
              <select
                value={arrAirportId}
                onChange={(e) => setArrAirportId(e.target.value)}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2.5 text-white text-sm focus:outline-hidden"
              >
                <option value="">Pilih Bandara Tujuan</option>
                {airports.map((airport) => (
                  <option key={airport.id} value={airport.id.toString()}>
                    {airport.city} ({airport.iata_code}) - {airport.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Tanggal Keberangkatan (Opsional)
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2.5 text-white text-sm focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-150 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50"
            >
              {loading ? "Mencari Jadwal..." : "Cari Penerbangan"}
            </button>
          </div>
        </form>
      </div>

      {/* Results Container */}
      {searched && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Hasil Pencarian</h3>
          {loading ? (
            <div className="py-12 text-center text-zinc-500 border border-zinc-800 rounded-2xl bg-zinc-900/10">
              Mencari jadwal penerbangan aktif...
            </div>
          ) : flights.length === 0 ? (
            <div className="py-12 text-center text-zinc-500 border border-zinc-800 rounded-2xl bg-zinc-900/10">
              Tidak ada jadwal penerbangan yang sesuai dengan pencarian Anda.
            </div>
          ) : (
            <div className="grid gap-4">
              {flights.map((flight) => (
                <div
                  key={flight.id}
                  className="flex flex-col md:flex-row md:items-center justify-between p-6 rounded-2xl border border-zinc-800 bg-zinc-900/20 hover:bg-zinc-900/40 transition-colors gap-6 shadow-md"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800 text-white font-mono font-bold text-sm">
                      {flight.airline.code}
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-base">{flight.flight_number}</h4>
                      <p className="text-zinc-500 text-xs mt-0.5">{flight.airline.name} • {flight.airplane.model}</p>
                    </div>
                  </div>

                  <div className="flex flex-1 items-center justify-between max-w-md gap-4">
                    <div className="text-center md:text-left">
                      <span className="text-sm font-semibold text-zinc-400 block uppercase">Asal</span>
                      <span className="text-lg font-bold text-white block mt-0.5">{flight.departure_airport.iata_code}</span>
                      <span className="text-[10px] text-zinc-500 block truncate max-w-[120px]">{flight.departure_airport.city}</span>
                    </div>

                    <div className="flex flex-col items-center flex-1">
                      <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Durasi</span>
                      <div className="h-0.5 w-full bg-zinc-800 relative mt-2">
                        <div className="absolute h-2 w-2 rounded-full bg-blue-500 -top-[3px] left-0"></div>
                        <div className="absolute h-2 w-2 rounded-full bg-indigo-500 -top-[3px] right-0"></div>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-400 mt-1">Direct</span>
                    </div>

                    <div className="text-center md:text-right">
                      <span className="text-sm font-semibold text-zinc-400 block uppercase">Tujuan</span>
                      <span className="text-lg font-bold text-white block mt-0.5">{flight.arrival_airport.iata_code}</span>
                      <span className="text-[10px] text-zinc-500 block truncate max-w-[120px]">{flight.arrival_airport.city}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 border-zinc-800/80 pt-4 md:pt-0">
                    <div className="flex flex-col text-left md:text-right">
                      <span className="text-2xl font-black text-white font-mono">
                        Rp {new Intl.NumberFormat("id-ID").format(Number(flight.price))}
                      </span>
                      <span className="text-[10px] text-zinc-500 mt-1">
                        Sisa {flight.available_seats} kursi tersedia
                      </span>
                    </div>
                    <button
                      onClick={() => handleBooking(flight.id)}
                      className="rounded-lg bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 transition-colors shadow-md shadow-blue-500/10"
                    >
                      Pesan Tiket
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
