"use client";

import { useEffect, useState } from "react";

interface Airport {
  id: number;
  name: string;
  city: string;
  iata_code: string;
}

interface Airline {
  id: number;
  name: string;
  code: string;
}

interface Airplane {
  id: number;
  airline_id: number;
  model: string;
  registration_number: string;
  capacity: number;
}

interface Flight {
  id: number;
  airline_id: number;
  airplane_id: number;
  departure_airport_id: number;
  arrival_airport_id: number;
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

interface ManifestPassenger {
  id: number;
  booking_id: number;
  full_name: string;
  gender: string;
  birth_date: string;
  passport_number: string | null;
  seat_number: string | null;
  booking: {
    booking_code: string;
    status: string;
    user: {
      name: string;
      email: string;
    };
  };
}

export default function AdminFlightsPage() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [airports, setAirports] = useState<Airport[]>([]);
  const [airlines, setAirlines] = useState<Airline[]>([]);
  const [airplanes, setAirplanes] = useState<Airplane[]>([]);
  const [filteredAirplanes, setFilteredAirplanes] = useState<Airplane[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Flight Form State
  const [airlineId, setAirlineId] = useState("");
  const [airplaneId, setAirplaneId] = useState("");
  const [depAirportId, setDepAirportId] = useState("");
  const [arrAirportId, setArrAirportId] = useState("");
  const [flightNumber, setFlightNumber] = useState("");
  const [depTime, setDepTime] = useState("");
  const [arrTime, setArrTime] = useState("");
  const [price, setPrice] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Manifest Panel State
  const [manifestFlight, setManifestFlight] = useState<Flight | null>(null);
  const [manifestList, setManifestList] = useState<ManifestPassenger[]>([]);
  const [manifestLoading, setManifestLoading] = useState(false);

  const fetchData = async () => {
    try {
      const [flightsRes, airportsRes, airlinesRes, airplanesRes] = await Promise.all([
        fetch("/api/flights"),
        fetch("/api/airports"),
        fetch("/api/airlines"),
        fetch("/api/airplanes"),
      ]);

      if (!flightsRes.ok || !airportsRes.ok || !airlinesRes.ok || !airplanesRes.ok) {
        throw new Error("Gagal mengambil data operasional dari server.");
      }

      const flightsData = await flightsRes.json();
      const airportsData = await airportsRes.json();
      const airlinesData = await airlinesRes.json();
      const airplanesData = await airplanesRes.json();

      setFlights(flightsData);
      setAirports(airportsData);
      setAirlines(airlinesData);
      setAirplanes(airplanesData);

      // Initialize form selects if records exist
      if (airlinesData.length > 0) setAirlineId(airlinesData[0].id.toString());
      if (airportsData.length > 0) setDepAirportId(airportsData[0].id.toString());
      if (airportsData.length > 1) {
        setArrAirportId(airportsData[1].id.toString());
      } else if (airportsData.length > 0) {
        setArrAirportId(airportsData[0].id.toString());
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter airplanes based on selected airline owner
  useEffect(() => {
    if (airlineId) {
      const selectedAirlineId = parseInt(airlineId);
      const filtered = airplanes.filter(p => p.airline_id === selectedAirlineId);
      setFilteredAirplanes(filtered);
      
      // Auto select the first airplane of that airline, if exists
      if (filtered.length > 0) {
        setAirplaneId(filtered[0].id.toString());
      } else {
        setAirplaneId("");
      }
    } else {
      setFilteredAirplanes([]);
      setAirplaneId("");
    }
  }, [airlineId, airplanes]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      !airlineId ||
      !airplaneId ||
      !depAirportId ||
      !arrAirportId ||
      !flightNumber ||
      !depTime ||
      !arrTime ||
      !price
    ) {
      setError("Silakan lengkapi semua field form.");
      return;
    }

    if (depAirportId === arrAirportId) {
      setError("Bandara asal dan tujuan tidak boleh sama.");
      return;
    }

    setFormLoading(true);

    try {
      const url = editingId ? `/api/flights/${editingId}` : "/api/flights";
      const method = editingId ? "PUT" : "POST";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          airline_id: parseInt(airlineId),
          airplane_id: parseInt(airplaneId),
          departure_airport_id: parseInt(depAirportId),
          arrival_airport_id: parseInt(arrAirportId),
          flight_number: flightNumber,
          departure_time: new Date(depTime).toISOString(),
          arrival_time: new Date(arrTime).toISOString(),
          price: parseFloat(price),
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal menyimpan jadwal.");

      setSuccess(editingId ? "Jadwal penerbangan berhasil diperbarui!" : "Jadwal penerbangan berhasil dibuat!");
      resetForm();
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (flight: Flight) => {
    // Format timestamp string to datetime-local input string (YYYY-MM-DDTHH:mm)
    const formatDateTime = (dateStr: string) => {
      const d = new Date(dateStr);
      const tzOffset = d.getTimezoneOffset() * 60000; // in ms
      const localISOTime = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
      return localISOTime;
    };

    setEditingId(flight.id);
    setAirlineId(flight.airline_id.toString());
    
    // Defer setting airplaneId so the filter effect runs first, but we can set it immediately if needed
    setTimeout(() => {
      setAirplaneId(flight.airplane_id.toString());
    }, 50);

    setDepAirportId(flight.departure_airport_id.toString());
    setArrAirportId(flight.arrival_airport_id.toString());
    setFlightNumber(flight.flight_number);
    setDepTime(formatDateTime(flight.departure_time));
    setArrTime(formatDateTime(flight.arrival_time));
    setPrice(flight.price.toString());
    
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus jadwal penerbangan ini? Semua tiket pesanan terkait akan terkena dampak.")) return;
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/flights/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal menghapus jadwal penerbangan.");

      setSuccess("Jadwal penerbangan berhasil dihapus!");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // View Manifest Action
  const handleViewManifest = async (flight: Flight) => {
    setManifestFlight(flight);
    setManifestLoading(true);
    setManifestList([]);
    setError("");

    try {
      const response = await fetch(`/api/flights/${flight.id}`);
      if (!response.ok) throw new Error("Gagal mengambil data manifest penumpang.");
      const data = await response.json();
      setManifestList(data.manifest || []);
    } catch (err: any) {
      setError(err.message);
      setManifestFlight(null);
    } finally {
      setManifestLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    if (airlines.length > 0) setAirlineId(airlines[0].id.toString());
    if (airports.length > 0) setDepAirportId(airports[0].id.toString());
    if (airports.length > 1) {
      setArrAirportId(airports[1].id.toString());
    }
    setFlightNumber("");
    setDepTime("");
    setArrTime("");
    setPrice("");
  };

  return (
    <div className="space-y-8 font-sans">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white">Penjadwalan Penerbangan (Scheduler)</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Buat rute penerbangan, tentukan pesawat yang digunakan, kelola ketersediaan kursi, dan pantau manifest penumpang.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
          {success}
        </div>
      )}

      {/* Manifest Viewer Drawer / Section */}
      {manifestFlight && (
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-6 shadow-lg backdrop-blur-md">
          <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-3">
            <h3 className="text-lg font-semibold text-white">
              Manifest Penumpang: <span className="text-indigo-400">{manifestFlight.flight_number}</span> 
              <span className="text-zinc-500 text-sm ml-2">
                ({manifestFlight.departure_airport.iata_code} &rarr; {manifestFlight.arrival_airport.iata_code})
              </span>
            </h3>
            <button
              onClick={() => setManifestFlight(null)}
              className="text-zinc-500 hover:text-zinc-300 text-sm font-semibold"
            >
              Tutup Manifest
            </button>
          </div>

          {manifestLoading ? (
            <div className="py-8 text-center text-zinc-500">Memuat manifest penumpang...</div>
          ) : manifestList.length === 0 ? (
            <div className="py-8 text-center text-zinc-500">Belum ada penumpang terdaftar untuk penerbangan ini.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-zinc-400">
                <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Kursi</th>
                    <th className="px-4 py-3">Nama Penumpang</th>
                    <th className="px-4 py-3">Gender</th>
                    <th className="px-4 py-3">Identitas / Paspor</th>
                    <th className="px-4 py-3">Kode Booking (PNR)</th>
                    <th className="px-4 py-3">Dipesan Oleh</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {manifestList.map((passenger) => (
                    <tr key={passenger.id} className="hover:bg-zinc-900/10 transition-colors">
                      <td className="px-4 py-4 font-mono font-bold text-white text-base">
                        {passenger.seat_number || <span className="text-zinc-600">-</span>}
                      </td>
                      <td className="px-4 py-4 text-white font-medium">{passenger.full_name}</td>
                      <td className="px-4 py-4 uppercase text-xs">{passenger.gender}</td>
                      <td className="px-4 py-4 font-mono text-xs">
                        {passenger.passport_number || <span className="text-zinc-600">N/A</span>}
                      </td>
                      <td className="px-4 py-4 font-mono text-zinc-300">{passenger.booking.booking_code}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col">
                          <span className="text-white text-xs">{passenger.booking.user.name}</span>
                          <span className="text-[10px] text-zinc-500">{passenger.booking.user.email}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                          passenger.booking.status === "confirmed"
                            ? "bg-green-500/10 text-green-400 ring-green-500/20"
                            : passenger.booking.status === "pending"
                            ? "bg-amber-500/10 text-amber-400 ring-amber-500/20"
                            : "bg-red-500/10 text-red-400 ring-red-500/20"
                        }`}>
                          {passenger.booking.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Form Column */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-md backdrop-blur-xs h-fit">
          <h3 className="text-lg font-semibold text-white mb-4">
            {editingId ? "Perbarui Penerbangan" : "Buat Jadwal Baru"}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Pilih Maskapai
              </label>
              <select
                value={airlineId}
                onChange={(e) => setAirlineId(e.target.value)}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white text-sm focus:outline-hidden"
              >
                {airlines.map((airline) => (
                  <option key={airline.id} value={airline.id.toString()}>
                    {airline.name} ({airline.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Pilih Pesawat (Armada)
              </label>
              <select
                value={airplaneId}
                onChange={(e) => setAirplaneId(e.target.value)}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white text-sm focus:outline-hidden"
              >
                {filteredAirplanes.length === 0 ? (
                  <option value="">Tidak ada pesawat milik maskapai ini</option>
                ) : (
                  filteredAirplanes.map((plane) => (
                    <option key={plane.id} value={plane.id.toString()}>
                      {plane.model} ({plane.registration_number}) - Kapasitas: {plane.capacity}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Bandara Asal
                </label>
                <select
                  value={depAirportId}
                  onChange={(e) => setDepAirportId(e.target.value)}
                  className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white text-sm focus:outline-hidden"
                >
                  {airports.map((airport) => (
                    <option key={airport.id} value={airport.id.toString()}>
                      {airport.iata_code} - {airport.city}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Bandara Tujuan
                </label>
                <select
                  value={arrAirportId}
                  onChange={(e) => setArrAirportId(e.target.value)}
                  className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white text-sm focus:outline-hidden"
                >
                  {airports.map((airport) => (
                    <option key={airport.id} value={airport.id.toString()}>
                      {airport.iata_code} - {airport.city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Nomor Penerbangan (Flight Number)
              </label>
              <input
                type="text"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
                placeholder="Misal: GA-102"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 text-sm font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Waktu Keberangkatan (WIB/Lokal)
              </label>
              <input
                type="datetime-local"
                value={depTime}
                onChange={(e) => setDepTime(e.target.value)}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Waktu Tiba (WIB/Lokal)
              </label>
              <input
                type="datetime-local"
                value={arrTime}
                onChange={(e) => setArrTime(e.target.value)}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Harga Tiket (Rupiah)
              </label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Misal: 1500000"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 text-sm font-mono"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={formLoading || filteredAirplanes.length === 0}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-blue-500 transition-colors disabled:opacity-50"
              >
                {formLoading ? "Menyimpan..." : editingId ? "Perbarui" : "Tambahkan"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Table Column */}
        <div className="lg:col-span-2 rounded-xl border border-zinc-800 bg-zinc-900/20 p-6 shadow-md h-fit">
          <h3 className="text-lg font-semibold text-white mb-4">Jadwal Penerbangan Terdaftar</h3>
          {loading ? (
            <div className="py-8 text-center text-zinc-500">Memuat data penerbangan...</div>
          ) : flights.length === 0 ? (
            <div className="py-8 text-center text-zinc-500">Belum ada jadwal penerbangan.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-zinc-400">
                <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-3 py-3 font-semibold">Nomor</th>
                    <th className="px-3 py-3 font-semibold">Rute</th>
                    <th className="px-3 py-3 font-semibold">Waktu Berangkat</th>
                    <th className="px-3 py-3 font-semibold">Harga</th>
                    <th className="px-3 py-3 font-semibold">Kursi</th>
                    <th className="px-3 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {flights.map((flight) => (
                    <tr key={flight.id} className="hover:bg-zinc-900/20 transition-colors">
                      <td className="px-3 py-4 font-mono font-bold text-white">
                        {flight.flight_number}
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex flex-col">
                          <span className="text-white font-medium">{flight.departure_airport.iata_code} &rarr; {flight.arrival_airport.iata_code}</span>
                          <span className="text-[10px] text-zinc-500 uppercase">{flight.airline.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-4 text-xs leading-5">
                        {new Date(flight.departure_time).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </td>
                      <td className="px-3 py-4 text-white font-medium text-xs font-mono">
                        Rp {new Intl.NumberFormat("id-ID").format(Number(flight.price))}
                      </td>
                      <td className="px-3 py-4 text-xs font-mono">
                        {flight.available_seats} / {flight.airplane.capacity}
                      </td>
                      <td className="px-3 py-4 text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleViewManifest(flight)}
                            className="rounded-md border border-indigo-500/20 px-2 py-1 text-indigo-400 hover:bg-indigo-500/10 hover:text-indigo-300 transition-colors text-xs font-semibold"
                            title="Manifest Penumpang"
                          >
                            Manifest
                          </button>
                          <button
                            onClick={() => handleEdit(flight)}
                            className="rounded-md border border-zinc-700 p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
                            title="Edit"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(flight.id)}
                            className="rounded-md border border-red-500/20 p-1 text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                            title="Hapus"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
