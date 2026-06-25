"use client";

import { useState, useEffect } from "react";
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

interface Seat {
  id: number;
  airplane_id: number;
  seat_number: string;
  class: "economy" | "business" | "first";
}

interface BookingFormProps {
  flight: Flight;
  allSeats: Seat[];
  occupiedSeats: string[];
  user: any;
}

interface PassengerInput {
  full_name: string;
  gender: "male" | "female";
  birth_date: string;
  passport_number: string;
  seat_number: string;
}

export default function BookingForm({ flight, allSeats, occupiedSeats, user }: BookingFormProps) {
  const router = useRouter();
  const [passengers, setPassengers] = useState<PassengerInput[]>([
    { full_name: user.name || "", gender: "male", birth_date: "", passport_number: "", seat_number: "" }
  ]);
  const [activePassengerIndex, setActivePassengerIndex] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load Midtrans Snap JS SDK
  useEffect(() => {
    const snapScriptUrl = "https://app.sandbox.midtrans.com/snap/snap.js";
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "SB-Mid-client-placeholder";

    const script = document.createElement("script");
    script.src = snapScriptUrl;
    script.setAttribute("data-client-key", clientKey);
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Kelompokkan kursi berdasarkan nomor baris
  const rowsMap: { [row: number]: Seat[] } = {};
  allSeats.forEach((seat) => {
    const match = seat.seat_number.match(/^(\d+)([A-Z])$/);
    if (match) {
      const rowNum = parseInt(match[1]);
      if (!rowsMap[rowNum]) {
        rowsMap[rowNum] = [];
      }
      rowsMap[rowNum].push(seat);
    }
  });

  // Urutkan kursi dalam baris berdasarkan huruf kolom (A, B, C...)
  Object.keys(rowsMap).forEach((row) => {
    rowsMap[parseInt(row)].sort((a, b) => a.seat_number.localeCompare(b.seat_number));
  });

  const rowNumbers = Object.keys(rowsMap)
    .map(Number)
    .sort((a, b) => a - b);

  // Tambah penumpang baru
  const addPassenger = () => {
    if (passengers.length >= flight.available_seats) {
      setError("Jumlah penumpang tidak boleh melebihi sisa kursi tersedia.");
      return;
    }
    setPassengers([
      ...passengers,
      { full_name: "", gender: "male", birth_date: "", passport_number: "", seat_number: "" }
    ]);
    setActivePassengerIndex(passengers.length);
  };

  // Hapus penumpang
  const removePassenger = (index: number) => {
    if (passengers.length === 1) return;
    const newList = passengers.filter((_, i) => i !== index);
    setPassengers(newList);
    setActivePassengerIndex(Math.max(0, index - 1));
  };

  // Update data input penumpang
  const updatePassengerField = (index: number, field: keyof PassengerInput, value: string) => {
    const newList = [...passengers];
    newList[index] = { ...newList[index], [field]: value };
    setPassengers(newList);
  };

  // Pilih kursi untuk penumpang aktif
  const selectSeat = (seatNumber: string) => {
    // Cek apakah kursi sudah digunakan oleh penumpang lain di form ini
    const alreadySelectedByOther = passengers.some(
      (p, idx) => idx !== activePassengerIndex && p.seat_number === seatNumber
    );

    if (alreadySelectedByOther) {
      setError(`Kursi ${seatNumber} sudah dipilih oleh penumpang lain pada pesanan ini.`);
      return;
    }

    updatePassengerField(activePassengerIndex, "seat_number", seatNumber);
    setError("");
  };

  // Hitung total harga dinamis berdasarkan kelas kursi yang dipilih
  const calculateTotal = () => {
    const basePrice = Number(flight.price);
    let total = 0;

    passengers.forEach((p) => {
      if (!p.seat_number) {
        total += basePrice; // default harga ekonomi jika belum memilih
        return;
      }
      const seatObj = allSeats.find((s) => s.seat_number === p.seat_number);
      if (seatObj?.class === "first") {
        total += basePrice * 2.0;
      } else if (seatObj?.class === "business") {
        total += basePrice * 1.5;
      } else {
        total += basePrice;
      }
    });

    return total;
  };

  // Submit Booking Form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Validasi pemilihan kursi lengkap
    const missingSeatIndex = passengers.findIndex((p) => !p.seat_number);
    if (missingSeatIndex !== -1) {
      setError(`Silakan pilih nomor kursi untuk Penumpang #${missingSeatIndex + 1}.`);
      setLoading(false);
      return;
    }

    try {
      // 1. Buat Booking di Backend
      const bookingRes = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          flight_id: flight.id,
          passengers: passengers.map((p) => ({
            full_name: p.full_name,
            gender: p.gender,
            birth_date: p.birth_date,
            passport_number: p.passport_number,
            seat_number: p.seat_number,
          })),
        }),
      });

      const bookingData = await bookingRes.json();
      if (!bookingRes.ok) {
        throw new Error(bookingData.message || "Gagal membuat kode booking.");
      }

      const bookingId = bookingData.booking.id;
      const bookingCode = bookingData.booking.booking_code;

      // 2. Lakukan Checkout Pembayaran ke Midtrans
      const checkoutRes = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          booking_id: bookingId,
        }),
      });

      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok) {
        throw new Error(checkoutData.message || "Gagal memproses checkout pembayaran.");
      }

      // 3. Tangani hasil pembayaran (Mock Mode vs Real Sandbox Snap)
      if (checkoutData.isMock) {
        // Alihkan langsung ke halaman simulator pembayaran lokal
        router.push(checkoutData.redirect_url);
      } else {
        // Buka Pop-Up Midtrans Snap
        if ((window as any).snap) {
          (window as any).snap.pay(checkoutData.token, {
            onSuccess: function (result: any) {
              router.push(`/eticket/${bookingCode}`);
            },
            onPending: function (result: any) {
              router.push(`/eticket/${bookingCode}`);
            },
            onError: function (result: any) {
              setError("Pembayaran Midtrans gagal diproses.");
              setLoading(false);
            },
            onClose: function () {
              setError("Anda menutup jendela pembayaran. Transaksi tertunda.");
              setLoading(false);
              router.push(`/eticket/${bookingCode}`); // User masih bisa melihat e-ticket pending
            },
          });
        } else {
          // Fallback redirect URL jika SDK Snap gagal dimuat
          router.push(checkoutData.redirect_url);
        }
      }
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan internal saat memproses reservasi.");
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12 font-sans">
      {/* Kolom Kiri: Manifest & Detail */}
      <div className="lg:col-span-7 space-y-6">
        {/* Detail Penerbangan */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 backdrop-blur-md">
          <div className="flex items-center gap-3 border-b border-zinc-800/80 pb-4 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 font-mono font-bold text-sm text-white">
              {flight.airline.code}
            </div>
            <div>
              <h3 className="font-bold text-white text-base">{flight.flight_number}</h3>
              <p className="text-zinc-500 text-xs">{flight.airline.name} • {flight.airplane.model}</p>
            </div>
          </div>

          <div className="flex justify-between items-center text-center sm:text-left gap-4">
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-500">Dari</span>
              <h4 className="text-lg font-bold text-white mt-0.5">{flight.departure_airport.iata_code}</h4>
              <p className="text-zinc-400 text-xs truncate max-w-[140px]">{flight.departure_airport.city}</p>
            </div>

            <div className="flex flex-col items-center flex-1 max-w-[120px]">
              <span className="text-[10px] text-zinc-600 font-medium">JADWAL</span>
              <div className="h-[1px] w-full bg-zinc-800 relative mt-2">
                <div className="absolute h-1.5 w-1.5 rounded-full bg-blue-500 -top-[3px] left-0"></div>
                <div className="absolute h-1.5 w-1.5 rounded-full bg-indigo-500 -top-[3px] right-0"></div>
              </div>
              <span className="text-[10px] text-zinc-400 mt-1">Direct</span>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-zinc-500">Tujuan</span>
              <h4 className="text-lg font-bold text-white mt-0.5">{flight.arrival_airport.iata_code}</h4>
              <p className="text-zinc-400 text-xs truncate max-w-[140px]">{flight.arrival_airport.city}</p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-zinc-800/80 grid grid-cols-2 text-xs text-zinc-400">
            <div>
              <span className="block text-[10px] text-zinc-500 uppercase font-semibold">Keberangkatan</span>
              {new Date(flight.departure_time).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
              })}
            </div>
            <div className="text-right">
              <span className="block text-[10px] text-zinc-500 uppercase font-semibold">Harga Dasar</span>
              <span className="text-white font-mono font-bold text-sm">
                Rp {new Intl.NumberFormat("id-ID").format(Number(flight.price))}
              </span>
            </div>
          </div>
        </div>

        {/* Input Penumpang */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-400">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Manifest Penumpang</h3>
              <button
                type="button"
                onClick={addPassenger}
                className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-1.5 text-xs font-semibold text-blue-400 hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                + Tambah Penumpang
              </button>
            </div>

            {passengers.map((passenger, index) => (
              <div
                key={index}
                onClick={() => setActivePassengerIndex(index)}
                className={`rounded-2xl border p-5 backdrop-blur-md transition-all duration-150 cursor-pointer ${
                  activePassengerIndex === index
                    ? "border-blue-500/50 bg-blue-500/[0.02]"
                    : "border-zinc-800 bg-zinc-900/20 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      activePassengerIndex === index ? "bg-blue-600 text-white" : "bg-zinc-800 text-zinc-400"
                    }`}>
                      {index + 1}
                    </span>
                    <span className="text-xs font-bold text-white">Penumpang #{index + 1}</span>
                    {passenger.seat_number && (
                      <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-400 uppercase tracking-wider ml-2">
                        Kursi: {passenger.seat_number}
                      </span>
                    )}
                  </div>
                  {passengers.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removePassenger(index);
                      }}
                      className="text-xs font-semibold text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>

                {activePassengerIndex === index && (
                  <div className="grid gap-4 sm:grid-cols-2 text-sm" onClick={(e) => e.stopPropagation()}>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">
                        Nama Lengkap (Sesuai KTP/Paspor)
                      </label>
                      <input
                        type="text"
                        required
                        value={passenger.full_name}
                        onChange={(e) => updatePassengerField(index, "full_name", e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className="block w-full rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-white text-xs focus:outline-hidden focus:border-zinc-700"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">
                        Jenis Kelamin
                      </label>
                      <select
                        value={passenger.gender}
                        onChange={(e) => updatePassengerField(index, "gender", e.target.value as any)}
                        className="block w-full rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-white text-xs focus:outline-hidden"
                      >
                        <option value="male">Laki-Laki</option>
                        <option value="female">Perempuan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">
                        Tanggal Lahir
                      </label>
                      <input
                        type="date"
                        required
                        value={passenger.birth_date}
                        onChange={(e) => updatePassengerField(index, "birth_date", e.target.value)}
                        className="block w-full rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-white text-xs focus:outline-hidden"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">
                        Nomor Identitas NIK / Paspor (Opsional)
                      </label>
                      <input
                        type="text"
                        value={passenger.passport_number}
                        onChange={(e) => updatePassengerField(index, "passport_number", e.target.value)}
                        placeholder="Contoh: 3171010101900001"
                        className="block w-full rounded-lg border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-white text-xs focus:outline-hidden focus:border-zinc-700"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Rincian Harga & Submit */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/20 p-6 space-y-4">
            <h4 className="text-sm font-bold text-white border-b border-zinc-800/80 pb-2">Rincian Pembayaran</h4>
            <div className="space-y-2 text-xs text-zinc-450 font-mono">
              {passengers.map((p, idx) => {
                const seatObj = allSeats.find((s) => s.seat_number === p.seat_number);
                const classLabel = seatObj?.class || "economy (default)";
                const classMultiplier = seatObj?.class === "first" ? 2.0 : seatObj?.class === "business" ? 1.5 : 1.0;
                const seatPrice = Number(flight.price) * classMultiplier;

                return (
                  <div key={idx} className="flex justify-between">
                    <span>Pax #{idx + 1} ({p.full_name || "Nama Belum Diisi"}) - {classLabel.toUpperCase()}</span>
                    <span className="text-white">Rp {new Intl.NumberFormat("id-ID").format(seatPrice)}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between items-center border-t border-zinc-800/80 pt-3 text-sm font-bold">
              <span className="text-white">Total Harga</span>
              <span className="text-emerald-400 font-mono text-lg">
                Rp {new Intl.NumberFormat("id-ID").format(calculateTotal())}
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-xs font-semibold text-white shadow-lg hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 cursor-pointer text-center"
            >
              {loading ? "Memproses Pemesanan..." : "Lanjutkan ke Pembayaran"}
            </button>
          </div>
        </form>
      </div>

      {/* Kolom Kanan: Visual Seat Picker */}
      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 backdrop-blur-md">
          <div className="text-center space-y-1 mb-6">
            <h3 className="font-bold text-white text-base">Pilih Kursi</h3>
            <p className="text-[10px] text-zinc-400">
              Penumpang: <span className="text-blue-400 font-bold">#{activePassengerIndex + 1} ({passengers[activePassengerIndex]?.full_name || "Belum ada nama"})</span>
            </p>
          </div>

          {/* Legenda Kursi */}
          <div className="grid grid-cols-3 gap-2 text-[10px] text-center border-b border-zinc-800/80 pb-4 mb-6">
            <div className="flex flex-col items-center gap-1.5">
              <div className="h-6 w-6 rounded-md bg-zinc-800 border border-zinc-700"></div>
              <span className="text-zinc-500">Tersedia</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="h-6 w-6 rounded-md bg-red-600/30 border border-red-500/50"></div>
              <span className="text-zinc-500">Terisi (Locked)</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="h-6 w-6 rounded-md bg-blue-600 border border-blue-500 shadow-md shadow-blue-500/20"></div>
              <span className="text-zinc-500">Pilihan Anda</span>
            </div>
          </div>

          {/* Layout Kabin Pesawat */}
          <div className="max-h-[500px] overflow-y-auto px-4 py-2 bg-zinc-950/40 rounded-xl border border-zinc-800/80 scrollbar-thin">
            <div className="text-center text-[10px] uppercase font-bold text-zinc-650 tracking-widest py-2 border-b border-zinc-800/40 mb-4">
              Depan (Cockpit)
            </div>

            <div className="space-y-4">
              {rowNumbers.map((rowNum) => {
                const rowSeats = rowsMap[rowNum];
                const seatClass = rowSeats[0]?.class || "economy";
                const isAisle6 = rowSeats.length === 6;

                return (
                  <div key={rowNum} className="flex flex-col items-center gap-1">
                    {/* Label Kelas Row (Ditampilkan jika awal segmen kelas) */}
                    {(rowNum === 1 || (rowNum > 1 && rowsMap[rowNum - 1]?.[0]?.class !== seatClass)) && (
                      <span className={`text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-sm mb-1 ${
                        seatClass === "first" 
                          ? "bg-purple-500/10 text-purple-400 border border-purple-500/20" 
                          : seatClass === "business" 
                          ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" 
                          : "bg-zinc-500/10 text-zinc-400 border border-zinc-850"
                      }`}>
                        {seatClass === "first" ? "First Class" : seatClass === "business" ? "Business" : "Economy"}
                      </span>
                    )}

                    <div className="flex items-center gap-2">
                      {/* Nomor baris di sebelah kiri */}
                      <span className="w-4 text-right text-[10px] font-mono text-zinc-600 font-bold">
                        {rowNum}
                      </span>

                      {/* Kursi */}
                      <div className="flex items-center gap-1.5">
                        {rowSeats.map((seat, idx) => {
                          const isOccupied = occupiedSeats.includes(seat.seat_number);
                          const isSelectedByActive = passengers[activePassengerIndex]?.seat_number === seat.seat_number;
                          const isSelectedByOther = passengers.some(
                            (p, i) => i !== activePassengerIndex && p.seat_number === seat.seat_number
                          );

                          let buttonStyle = "bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-500";
                          let disabled = false;

                          if (isOccupied) {
                            buttonStyle = "bg-red-500/10 border-red-500/20 text-red-500 cursor-not-allowed";
                            disabled = true;
                          } else if (isSelectedByActive) {
                            buttonStyle = "bg-blue-600 border-blue-500 text-white font-bold shadow-md shadow-blue-500/25 scale-105";
                          } else if (isSelectedByOther) {
                            buttonStyle = "bg-indigo-950/60 border-indigo-700/50 text-indigo-400 cursor-not-allowed";
                            disabled = true;
                          }

                          // Tambahkan aisle visual
                          const shouldRenderAisle = isAisle6 ? idx === 2 : idx === 1;

                          return (
                            <div key={seat.id} className="flex items-center">
                              <button
                                type="button"
                                disabled={disabled}
                                onClick={() => selectSeat(seat.seat_number)}
                                title={`${seat.seat_number} (${seatClass.toUpperCase()})`}
                                className={`h-8 w-8 rounded-lg border text-[9px] font-mono transition-all flex items-center justify-center cursor-pointer ${buttonStyle}`}
                              >
                                {seat.seat_number.slice(-1)}
                              </button>

                              {/* Aisle (Koridor Tengah) */}
                              {shouldRenderAisle && (
                                <div className="w-5 flex justify-center text-[8px] font-bold text-zinc-700 select-none">
                                  AISLE
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center text-[10px] uppercase font-bold text-zinc-650 tracking-widest py-2 border-t border-zinc-800/40 mt-4">
              Belakang (Galley)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
