"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";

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

interface Passenger {
  id: number;
  full_name: string;
  gender: "male" | "female";
  birth_date: string;
  passport_number: string | null;
  seat_number: string;
}

interface Payment {
  id: number;
  booking_id: number;
  payment_method: string;
  amount: string;
  payment_status: string;
  transaction_code: string;
}

interface Booking {
  id: number;
  booking_code: string;
  total_passengers: number;
  total_price: string;
  status: "pending" | "confirmed" | "cancelled";
  created_at: string;
  flight: Flight;
  passengers: Passenger[];
  payments?: Payment[];
}

export default function ETicketPage() {
  const params = useParams();
  const router = useRouter();
  const bookingCode = (params.bookingCode as string) || "";

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!bookingCode) return;

    const fetchBooking = async () => {
      try {
        const response = await fetch(`/api/bookings/${bookingCode}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("E-Ticket / Booking tidak ditemukan.");
          }
          throw new Error("Gagal mengambil data dari server.");
        }

        const data = await response.json();
        setBooking(data);
        
        // Simpan ke cache lokal untuk akses luring (offline)
        localStorage.setItem(`eticket-${bookingCode}`, JSON.stringify(data));
        setIsOfflineMode(false);
      } catch (err: any) {
        console.warn("Koneksi gagal atau offline. Mencoba membaca dari cache lokal...", err);
        
        // Coba ambil dari penyimpanan lokal (caching offline)
        const cachedData = localStorage.getItem(`eticket-${bookingCode}`);
        if (cachedData) {
          setBooking(JSON.parse(cachedData));
          setIsOfflineMode(true);
        } else {
          setError(err.message || "Gagal memuat e-ticket. Anda sedang offline dan tiket ini belum tersimpan di cache lokal.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [bookingCode]);

  // Fungsi cetak tiket
  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400 font-mono text-xs">
        Memuat E-Ticket Digital...
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 p-6 text-center text-zinc-100 font-sans">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-md space-y-4">
          <div className="text-red-500 text-3xl font-bold">⚠️</div>
          <h2 className="text-xl font-bold">Gagal Memuat E-Ticket</h2>
          <p className="text-zinc-400 text-xs leading-relaxed">{error}</p>
          <div className="pt-4">
            <Link
              href="/"
              className="inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const flight = booking.flight;
  const departureDate = new Date(flight.departure_time);
  const arrivalDate = new Date(flight.arrival_time);

  return (
    <div className="min-h-screen bg-radial from-zinc-900 via-zinc-950 to-black text-zinc-100 py-12 px-6 sm:px-8 font-sans print:bg-white print:text-black print:p-0">
      <div className="w-full max-w-2xl mx-auto space-y-6 print:max-w-full">
        {/* Banner Offline Mode */}
        {isOfflineMode && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-center text-xs text-amber-400 font-semibold flex items-center justify-center gap-2 print:hidden">
            <span>🔌 Anda sedang offline. Menampilkan data E-Ticket dari cache penyimpanan lokal.</span>
          </div>
        )}

        {/* Tombol Aksi - Disembunyikan saat cetak */}
        <div className="flex justify-between items-center print:hidden">
          <Link
            href="/"
            className="rounded-lg border border-zinc-800 bg-zinc-900/40 px-4 py-2 text-xs font-semibold text-zinc-350 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            &larr; Kembali ke Beranda
          </Link>
          <button
            onClick={handlePrint}
            className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors shadow-md shadow-blue-500/10 cursor-pointer"
          >
            Cetak / Download PDF
          </button>
        </div>

        {/* Tanda E-Ticket */}
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 shadow-2xl backdrop-blur-md overflow-hidden relative print:border-black print:bg-white print:shadow-none">
          {/* Status Badge */}
          <div className="absolute top-6 right-6">
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              booking.status === "confirmed"
                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 print:bg-emerald-100 print:text-emerald-800"
                : booking.status === "pending"
                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20 print:bg-amber-100 print:text-amber-800"
                : "bg-red-500/10 text-red-400 border border-red-500/20 print:bg-red-100 print:text-red-800"
            }`}>
              {booking.status === "confirmed" ? "Confirmed" : booking.status === "pending" ? "Pending Payment" : "Cancelled"}
            </span>
          </div>

          {/* Header Tiket */}
          <div className="p-8 border-b border-zinc-850/80 print:border-zinc-300">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-mono font-bold text-base shadow-lg print:border print:border-black">
                {flight.airline.code}
              </div>
              <div>
                <h2 className="text-lg font-black text-white print:text-black">E-BOARDING TICKET</h2>
                <p className="text-zinc-500 text-xs font-mono mt-0.5">PNR CODE: <strong className="text-blue-400 print:text-black">{booking.booking_code}</strong></p>
              </div>
            </div>
          </div>

          {/* Bagian Rute Penerbangan */}
          <div className="p-8 grid gap-8 sm:grid-cols-7 border-b border-zinc-850/80 items-center print:border-zinc-300">
            <div className="sm:col-span-3 space-y-1">
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold block">Keberangkatan</span>
              <h3 className="text-2xl font-black text-white font-mono print:text-black">{flight.departure_airport.iata_code}</h3>
              <p className="text-xs text-zinc-300 font-semibold">{flight.departure_airport.city}</p>
              <p className="text-[10px] text-zinc-550 leading-relaxed font-medium">{flight.departure_airport.name}</p>
              <p className="text-[10px] font-mono text-zinc-400 pt-2 print:text-black">
                {departureDate.toLocaleDateString("id-ID", {
                  weekday: "short", day: "numeric", month: "short", year: "numeric"
                })} pukul {departureDate.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
              </p>
            </div>

            <div className="sm:col-span-1 flex flex-col items-center justify-center">
              <span className="text-[10px] text-zinc-650 font-bold tracking-wider">{flight.flight_number}</span>
              <div className="h-[1px] w-full bg-zinc-800 relative mt-2 print:bg-zinc-300">
                <div className="absolute h-1.5 w-1.5 rounded-full bg-blue-500 -top-[3px] left-0 print:border print:border-black"></div>
                <div className="absolute h-1.5 w-1.5 rounded-full bg-indigo-500 -top-[3px] right-0 print:border print:border-black"></div>
              </div>
              <span className="text-[9px] text-zinc-500 mt-1 font-mono">Direct</span>
            </div>

            <div className="sm:col-span-3 text-right space-y-1">
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold block">Tujuan</span>
              <h3 className="text-2xl font-black text-white font-mono print:text-black">{flight.arrival_airport.iata_code}</h3>
              <p className="text-xs text-zinc-300 font-semibold">{flight.arrival_airport.city}</p>
              <p className="text-[10px] text-zinc-550 leading-relaxed font-medium">{flight.arrival_airport.name}</p>
              <p className="text-[10px] font-mono text-zinc-400 pt-2 print:text-black">
                {arrivalDate.toLocaleDateString("id-ID", {
                  weekday: "short", day: "numeric", month: "short", year: "numeric"
                })} pukul {arrivalDate.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
              </p>
            </div>
          </div>

          {/* Bagian Penumpang & QR Code */}
          <div className="p-8 grid gap-8 sm:grid-cols-12 print:grid-cols-12">
            {/* Manifest */}
            <div className="sm:col-span-8 print:col-span-8 space-y-4">
              <h3 className="text-xs uppercase font-bold tracking-widest text-zinc-500">Manifest Penumpang</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono text-zinc-400 print:text-black">
                  <thead>
                    <tr className="text-zinc-500 border-b border-zinc-850/60 pb-2 print:border-zinc-300">
                      <th className="pb-2 font-bold uppercase">Nama Penumpang</th>
                      <th className="pb-2 font-bold uppercase">Gender</th>
                      <th className="pb-2 font-bold uppercase text-right">Nomor Kursi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850/30 print:divide-zinc-200">
                    {booking.passengers.map((passenger) => (
                      <tr key={passenger.id} className="text-zinc-200 print:text-black">
                        <td className="py-2.5 font-bold">{passenger.full_name}</td>
                        <td className="py-2.5 text-zinc-400 uppercase print:text-black">{passenger.gender === "male" ? "Laki-laki" : "Perempuan"}</td>
                        <td className="py-2.5 text-right font-black text-blue-400 text-sm print:text-black">{passenger.seat_number}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* QR Code Security Scan */}
            <div className="sm:col-span-4 print:col-span-4 flex flex-col items-center justify-center border-l border-zinc-850/80 pl-6 sm:border-l sm:pl-6 print:border-zinc-300">
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 shadow-inner print:border-zinc-300">
                {/* QR Code dari API publik, jika offline tampilkan kotak identifikasi */}
                {!isOfflineMode ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${booking.booking_code}`}
                    alt={`QR Code Booking ${booking.booking_code}`}
                    className="h-28 w-28 object-contain print:invert-0"
                  />
                ) : (
                  <div className="h-28 w-28 flex flex-col items-center justify-center bg-zinc-900 text-[10px] text-zinc-500 font-mono text-center px-2 rounded-lg border border-zinc-850 border-dashed">
                    <span>QR CODE</span>
                    <span className="text-amber-500 font-bold mt-1">OFFLINE</span>
                  </div>
                )}
              </div>
              <span className="text-[9px] font-mono text-zinc-550 mt-2 tracking-widest text-center print:text-black">
                SCAN FOR BOARDING
              </span>
            </div>
          </div>

          {/* Footer Tiket */}
          <div className="bg-zinc-950/60 p-6 text-[10px] text-zinc-550 text-center font-mono border-t border-zinc-850/80 print:bg-white print:text-black print:border-zinc-300">
            METODE PEMBAYARAN: {booking.payments?.[0]?.payment_method?.toUpperCase() || "MIDTRANS"} • TOTAL TARIF: Rp {new Intl.NumberFormat("id-ID").format(Number(booking.total_price))}
          </div>
        </div>
      </div>
    </div>
  );
}
