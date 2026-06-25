"use client";

import { useEffect, useState } from "react";

interface Airport {
  id: number;
  name: string;
  city: string;
  country: string;
  iata_code: string;
}

export default function AdminAirportsPage() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form State
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [iataCode, setIataCode] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const fetchAirports = async () => {
    try {
      const response = await fetch("/api/airports");
      if (!response.ok) throw new Error("Gagal mengambil data bandara.");
      const data = await response.json();
      setAirports(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAirports();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name || !city || !country || !iataCode) {
      setError("Silakan isi semua kolom.");
      return;
    }

    setFormLoading(true);

    try {
      const url = editingId ? `/api/airports/${editingId}` : "/api/airports";
      const method = editingId ? "PUT" : "POST";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, city, country, iata_code: iataCode }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal menyimpan data bandara.");

      setSuccess(editingId ? "Bandara berhasil diperbarui!" : "Bandara berhasil ditambahkan!");
      resetForm();
      fetchAirports();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (airport: Airport) => {
    setEditingId(airport.id);
    setName(airport.name);
    setCity(airport.city);
    setCountry(airport.country);
    setIataCode(airport.iata_code);
    setError("");
    setSuccess("");
    // Scroll to form
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus bandara ini?")) return;
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/airports/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal menghapus bandara.");

      setSuccess("Bandara berhasil dihapus!");
      fetchAirports();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCity("");
    setCountry("");
    setIataCode("");
  };

  return (
    <div className="space-y-8 font-sans">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white">Kelola Bandara</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Tambah, perbarui, dan hapus data bandara (Airports) yang terdaftar.
          </p>
        </div>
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

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Form Column */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-md backdrop-blur-xs h-fit">
          <h3 className="text-lg font-semibold text-white mb-4">
            {editingId ? "Perbarui Bandara" : "Tambah Bandara Baru"}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Nama Bandara
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Misal: Soekarno-Hatta International"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Kota
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Misal: Tangerang"
                  className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Negara
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Misal: Indonesia"
                  className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Kode IATA
              </label>
              <input
                type="text"
                value={iataCode}
                onChange={(e) => setIataCode(e.target.value)}
                maxLength={5}
                placeholder="Misal: CGK"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm font-mono uppercase"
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
          <h3 className="text-lg font-semibold text-white mb-4">Daftar Bandara Terdaftar</h3>
          {loading ? (
            <div className="py-8 text-center text-zinc-500">Memuat data bandara...</div>
          ) : airports.length === 0 ? (
            <div className="py-8 text-center text-zinc-500">Belum ada bandara terdaftar.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-zinc-400">
                <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Kode</th>
                    <th className="px-4 py-3 font-semibold">Nama Bandara</th>
                    <th className="px-4 py-3 font-semibold">Lokasi</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {airports.map((airport) => (
                    <tr key={airport.id} className="hover:bg-zinc-900/20 transition-colors">
                      <td className="px-4 py-4 font-mono font-bold text-white text-base">
                        {airport.iata_code}
                      </td>
                      <td className="px-4 py-4 text-white font-medium">{airport.name}</td>
                      <td className="px-4 py-4 text-xs">
                        {airport.city}, {airport.country}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleEdit(airport)}
                            className="rounded-md border border-zinc-700 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
                            title="Edit"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(airport.id)}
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
