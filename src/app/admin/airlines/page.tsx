"use client";

import { useEffect, useState } from "react";

interface Airline {
  id: number;
  name: string;
  code: string;
  logo: string | null;
  description: string | null;
  photos: string | null;
}

export default function AdminAirlinesPage() {
  const [airlines, setAirlines] = useState<Airline[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form State
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [logo, setLogo] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const fetchAirlines = async () => {
    try {
      const response = await fetch("/api/airlines");
      if (!response.ok) throw new Error("Gagal mengambil data maskapai.");
      const data = await response.json();
      setAirlines(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAirlines();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name || !code) {
      setError("Nama dan Kode maskapai wajib diisi.");
      return;
    }

    setFormLoading(true);

    try {
      const url = editingId ? `/api/airlines/${editingId}` : "/api/airlines";
      const method = editingId ? "PUT" : "POST";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          name, 
          code, 
          logo: logo || null, 
          description: description || null, 
          photos: photos || null 
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal menyimpan data maskapai.");

      setSuccess(editingId ? "Maskapai berhasil diperbarui!" : "Maskapai berhasil ditambahkan!");
      resetForm();
      fetchAirlines();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (airline: Airline) => {
    setEditingId(airline.id);
    setName(airline.name);
    setCode(airline.code);
    setLogo(airline.logo || "");
    setDescription(airline.description || "");
    setPhotos(airline.photos || "");
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus maskapai ini? Semua armada dan penerbangan maskapai ini akan ikut terhapus.")) return;
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/airlines/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal menghapus maskapai.");

      setSuccess("Maskapai berhasil dihapus!");
      fetchAirlines();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCode("");
    setLogo("");
    setDescription("");
    setPhotos("");
  };

  return (
    <div className="space-y-8 font-sans">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white">Kelola Maskapai</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Daftarkan maskapai penerbangan, perbarui info detail, logo, dan rincian kontak.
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

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Form Column */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-md backdrop-blur-xs h-fit">
          <h3 className="text-lg font-semibold text-white mb-4">
            {editingId ? "Perbarui Maskapai" : "Tambah Maskapai Baru"}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Nama Maskapai
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Misal: Garuda Indonesia"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Kode Panggil (Airline Code)
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Misal: GIA"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                URL Logo Maskapai
              </label>
              <input
                type="text"
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
                placeholder="Misal: /logos/garuda.png"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Foto Maskapai (Alternatif)
              </label>
              <input
                type="text"
                value={photos}
                onChange={(e) => setPhotos(e.target.value)}
                placeholder="URL Gambar utama armada maskapai"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Deskripsi
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deskripsi singkat profil maskapai..."
                rows={3}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-800/40 px-3 py-2 text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 text-sm"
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
          <h3 className="text-lg font-semibold text-white mb-4">Daftar Maskapai Aktif</h3>
          {loading ? (
            <div className="py-8 text-center text-zinc-500">Memuat data maskapai...</div>
          ) : airlines.length === 0 ? (
            <div className="py-8 text-center text-zinc-500">Belum ada maskapai terdaftar.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-zinc-400">
                <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Kode</th>
                    <th className="px-4 py-3 font-semibold">Nama Maskapai</th>
                    <th className="px-4 py-3 font-semibold">Keterangan</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {airlines.map((airline) => (
                    <tr key={airline.id} className="hover:bg-zinc-900/20 transition-colors">
                      <td className="px-4 py-4 font-mono font-bold text-white text-base">
                        {airline.code}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          {airline.logo && (
                            <img
                              src={airline.logo}
                              alt={airline.name}
                              className="h-6 w-6 object-contain rounded"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = "none";
                              }}
                            />
                          )}
                          <span className="text-white font-medium">{airline.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs max-w-xs truncate">
                        {airline.description || <span className="text-zinc-600">Tidak ada deskripsi</span>}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleEdit(airline)}
                            className="rounded-md border border-zinc-700 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
                            title="Edit"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(airline.id)}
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
