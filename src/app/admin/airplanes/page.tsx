"use client";

import { useEffect, useState } from "react";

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
  description: string | null;
  photos: string | null;
  airline: Airline;
}

export default function AdminAirplanesPage() {
  const [airplanes, setAirplanes] = useState<Airplane[]>([]);
  const [airlines, setAirlines] = useState<Airline[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Airplane Form State
  const [airlineId, setAirlineId] = useState("");
  const [model, setModel] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [capacity, setCapacity] = useState("0"); // Initialized to 0, synced via seat generation
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Seat Configuration State (Modal-like view)
  const [configAirplane, setConfigAirplane] = useState<Airplane | null>(null);
  const [seatRows, setSeatRows] = useState("10");
  const [seatCols, setSeatCols] = useState("A,B,C,D,E,F");
  const [classRanges, setClassRanges] = useState([
    { rowStart: "1", rowEnd: "2", class: "first" },
    { rowStart: "3", rowEnd: "5", class: "business" },
    { rowStart: "6", rowEnd: "10", class: "economy" },
  ]);
  const [seatLoading, setSeatLoading] = useState(false);

  const fetchData = async () => {
    try {
      const [planesRes, airlinesRes] = await Promise.all([
        fetch("/api/airplanes"),
        fetch("/api/airlines"),
      ]);

      if (!planesRes.ok || !airlinesRes.ok) throw new Error("Gagal mengambil data dari server.");

      const planesData = await planesRes.json();
      const airlinesData = await airlinesRes.json();

      setAirplanes(planesData);
      setAirlines(airlinesData);
      if (airlinesData.length > 0) {
        setAirlineId(airlinesData[0].id.toString());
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!airlineId || !model || !regNumber) {
      setError("Silakan isi semua kolom utama.");
      return;
    }

    setFormLoading(true);

    try {
      const url = editingId ? `/api/airplanes/${editingId}` : "/api/airplanes";
      const method = editingId ? "PUT" : "POST";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          airline_id: parseInt(airlineId),
          model,
          registration_number: regNumber,
          capacity: parseInt(capacity),
          description: description || null,
          photos: photos || null,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal menyimpan armada.");

      setSuccess(editingId ? "Armada berhasil diperbarui!" : "Armada berhasil ditambahkan! Silakan atur denah kursi untuk mengaktifkan kapasitas pesawat.");
      resetForm();
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (plane: Airplane) => {
    setEditingId(plane.id);
    setAirlineId(plane.airline_id.toString());
    setModel(plane.model);
    setRegNumber(plane.registration_number);
    setCapacity(plane.capacity.toString());
    setDescription(plane.description || "");
    setPhotos(plane.photos || "");
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus pesawat ini? Semua data denah kursi dan jadwal penerbangan pesawat ini akan ikut terhapus.")) return;
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/airplanes/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal menghapus pesawat.");

      setSuccess("Pesawat berhasil dihapus!");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Configure Seats Action
  const handleGenerateSeats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configAirplane) return;

    setError("");
    setSuccess("");
    setSeatLoading(true);

    const colsLetters = seatCols.split(",").map(c => c.trim()).filter(Boolean);

    try {
      const response = await fetch("/api/seats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          airplane_id: configAirplane.id,
          rowsCount: parseInt(seatRows),
          colsLetters,
          classMappings: classRanges,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal menghasilkan peta kursi.");

      setSuccess(data.message);
      setConfigAirplane(null);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSeatLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    if (airlines.length > 0) setAirlineId(airlines[0].id.toString());
    setModel("");
    setRegNumber("");
    setCapacity("0");
    setDescription("");
    setPhotos("");
  };

  const addRangeRow = () => {
    setClassRanges([...classRanges, { rowStart: "", rowEnd: "", class: "economy" }]);
  };

  const removeRangeRow = (index: number) => {
    setClassRanges(classRanges.filter((_, idx) => idx !== index));
  };

  const updateRangeRow = (index: number, field: string, value: string) => {
    const updated = classRanges.map((range, idx) => {
      if (idx === index) {
        return { ...range, [field]: value };
      }
      return range;
    });
    setClassRanges(updated);
  };

  return (
    <div className="space-y-8 font-sans">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white">Kelola Armada Pesawat</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Daftarkan armada pesawat, tentukan maskapai pemilik, dan kelola konfigurasi denah kursi secara batch.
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

      {/* Seat Configurator Drawer/Section if active */}
      {configAirplane && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-950/20 p-6 shadow-lg backdrop-blur-md">
          <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-3">
            <h3 className="text-lg font-semibold text-white">
              Konfigurasi Denah Kursi: <span className="text-blue-400">{configAirplane.model} ({configAirplane.registration_number})</span>
            </h3>
            <button
              onClick={() => setConfigAirplane(null)}
              className="text-zinc-500 hover:text-zinc-300 text-sm"
            >
              Tutup Panel
            </button>
          </div>

          <form onSubmit={handleGenerateSeats} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Jumlah Baris (Rows)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={seatRows}
                  onChange={(e) => setSeatRows(e.target.value)}
                  className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Abjad Kolom (Pemisah Koma)
                </label>
                <input
                  type="text"
                  value={seatCols}
                  onChange={(e) => setSeatCols(e.target.value)}
                  className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden text-sm font-mono uppercase"
                  placeholder="A,B,C,D,E,F"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Pembagian Kelas Kursi Berdasarkan Baris
                </label>
                <button
                  type="button"
                  onClick={addRangeRow}
                  className="text-xs font-semibold text-blue-400 hover:text-blue-300"
                >
                  + Tambah Rentang Kelas
                </button>
              </div>

              <div className="space-y-3">
                {classRanges.map((range, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <span className="text-sm text-zinc-500">Baris</span>
                    <input
                      type="number"
                      required
                      placeholder="Dari"
                      value={range.rowStart}
                      onChange={(e) => updateRangeRow(index, "rowStart", e.target.value)}
                      className="w-20 rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-1.5 text-white text-sm"
                    />
                    <span className="text-sm text-zinc-500">s/d</span>
                    <input
                      type="number"
                      required
                      placeholder="Ke"
                      value={range.rowEnd}
                      onChange={(e) => updateRangeRow(index, "rowEnd", e.target.value)}
                      className="w-20 rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-1.5 text-white text-sm"
                    />
                    <select
                      value={range.class}
                      onChange={(e) => updateRangeRow(index, "class", e.target.value)}
                      className="rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-1.5 text-white text-sm focus:outline-hidden"
                    >
                      <option value="economy">Economy Class</option>
                      <option value="business">Business Class</option>
                      <option value="first">First Class</option>
                    </select>

                    {classRanges.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRangeRow(index)}
                        className="text-red-400 hover:text-red-300 text-sm font-semibold ml-2"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={seatLoading}
                className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-blue-500 transition-colors disabled:opacity-50"
              >
                {seatLoading ? "Membuat Peta Kursi..." : "Generate & Sinkronkan Kursi Pesawat"}
              </button>
              <button
                type="button"
                onClick={() => setConfigAirplane(null)}
                className="rounded-lg border border-zinc-700 px-6 py-2.5 text-sm font-semibold text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Form Column */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-md backdrop-blur-xs h-fit">
          <h3 className="text-lg font-semibold text-white mb-4">
            {editingId ? "Perbarui Pesawat" : "Tambah Pesawat Baru"}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Pilih Maskapai
              </label>
              <select
                value={airlineId}
                onChange={(e) => setAirlineId(e.target.value)}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
              >
                {airlines.length === 0 ? (
                  <option value="">Belum ada maskapai terdaftar</option>
                ) : (
                  airlines.map((airline) => (
                    <option key={airline.id} value={airline.id.toString()}>
                      {airline.name} ({airline.code})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Model Pesawat
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Misal: Boeing 737-800NG atau Airbus A320"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Nomor Registrasi (Tail Number)
              </label>
              <input
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                placeholder="Misal: PK-GMC"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 tracking-wider mb-2">
                Kapasitas Kursi (Terkunci)
              </label>
              <input
                type="text"
                disabled
                value={`${capacity} kursi`}
                className="block w-full rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-zinc-500 text-sm font-mono cursor-not-allowed"
              />
              <span className="text-zinc-600 text-[10px] block mt-1">
                *Kapasitas akan terhitung otomatis saat Anda men-generate denah kursi.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                URL Gambar Utama Pesawat
              </label>
              <input
                type="text"
                value={photos}
                onChange={(e) => setPhotos(e.target.value)}
                placeholder="Misal: /planes/b737.png"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Catatan/Deskripsi tambahan
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Keterangan operasional pesawat..."
                rows={3}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 text-sm"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={formLoading}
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
          <h3 className="text-lg font-semibold text-white mb-4">Daftar Armada Terdaftar</h3>
          {loading ? (
            <div className="py-8 text-center text-zinc-500">Memuat data armada pesawat...</div>
          ) : airplanes.length === 0 ? (
            <div className="py-8 text-center text-zinc-500">Belum ada armada pesawat terdaftar.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-zinc-400">
                <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Registrasi</th>
                    <th className="px-4 py-3 font-semibold">Model Pesawat</th>
                    <th className="px-4 py-3 font-semibold">Maskapai</th>
                    <th className="px-4 py-3 font-semibold">Kapasitas</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {airplanes.map((plane) => (
                    <tr key={plane.id} className="hover:bg-zinc-900/20 transition-colors">
                      <td className="px-4 py-4 font-mono font-bold text-white text-base">
                        {plane.registration_number}
                      </td>
                      <td className="px-4 py-4 text-white font-medium">{plane.model}</td>
                      <td className="px-4 py-4 text-xs font-semibold">{plane.airline.name}</td>
                      <td className="px-4 py-4">
                        <span className="font-mono text-white font-bold">{plane.capacity}</span> kursi
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setConfigAirplane(plane)}
                            className="rounded-md border border-blue-500/20 px-2.5 py-1.5 text-blue-400 hover:bg-blue-500/10 hover:text-blue-300 transition-colors text-xs font-semibold"
                            title="Atur Denah Kursi"
                          >
                            Atur Kursi
                          </button>
                          <button
                            onClick={() => handleEdit(plane)}
                            className="rounded-md border border-zinc-700 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
                            title="Edit"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(plane.id)}
                            className="rounded-md border border-red-500/20 p-1.5 text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                            title="Hapus"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
