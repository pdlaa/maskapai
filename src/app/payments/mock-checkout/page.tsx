"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, Suspense } from "react";

function MockCheckoutComponent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const orderId = searchParams.get("order_id") || "";
  const amount = searchParams.get("amount") || "0";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [bookingCode, setBookingCode] = useState("");

  useEffect(() => {
    if (orderId) {
      const parts = orderId.split("-");
      setBookingCode(parts.slice(1, -1).join("-"));
    }
  }, [orderId]);

  const handleSimulatePayment = async (status: "settlement" | "expire") => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/payments/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          order_id: orderId,
          transaction_status: status,
          gross_amount: amount,
          status_code: status === "settlement" ? "200" : "407",
          payment_type: "bank_transfer_mock",
          is_mock: true,
        }),
      });

      if (!response.ok) {
        throw new Error("Gagal memproses webhook simulasi.");
      }

      if (status === "settlement") {
        setSuccess(true);
        setTimeout(() => {
          router.push(`/eticket/${bookingCode}`);
        }, 1500);
      } else {
        setError("Simulasi pembayaran gagal/dibatalkan.");
        setTimeout(() => {
          router.push("/");
        }, 2000);
      }
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan saat memproses pembayaran.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-radial from-zinc-900 via-zinc-950 to-black p-6 text-zinc-100 font-sans">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 shadow-2xl backdrop-blur-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold text-xl shadow-lg">
            M
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Simulasi Pembayaran</h2>
          <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">Midtrans Sandbox Gateway</p>
        </div>

        <div className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-zinc-950/40 p-4 text-xs font-mono space-y-3">
          <div className="flex justify-between items-center pt-1">
            <span className="text-zinc-500">Order ID</span>
            <span className="text-white text-right break-all max-w-[200px]">{orderId}</span>
          </div>
          <div className="flex justify-between items-center pt-3">
            <span className="text-zinc-500">Kode Booking (PNR)</span>
            <span className="text-blue-400 font-bold">{bookingCode}</span>
          </div>
          <div className="flex justify-between items-center pt-3">
            <span className="text-zinc-500">Jumlah Tagihan</span>
            <span className="text-emerald-400 font-bold text-sm">
              Rp {new Intl.NumberFormat("id-ID").format(Number(amount))}
            </span>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-center text-xs text-red-400">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-center text-xs text-emerald-400 font-medium">
            Pembayaran Sukses! Mengalihkan ke E-Ticket Anda...
          </div>
        )}

        <div className="space-y-3 pt-2">
          <button
            onClick={() => handleSimulatePayment("settlement")}
            disabled={loading || success}
            className="w-full rounded-lg bg-blue-600 py-3 text-xs font-semibold text-white hover:bg-blue-500 transition-colors shadow-md disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Memproses..." : "Bayar Sekarang (Simulasi Berhasil)"}
          </button>

          <button
            onClick={() => handleSimulatePayment("expire")}
            disabled={loading || success}
            className="w-full rounded-lg border border-zinc-800 bg-transparent py-3 text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Batalkan Pembayaran (Simulasi Gagal)
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MockCheckout() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400 text-xs font-mono">
        Memuat simulator pembayaran...
      </div>
    }>
      <MockCheckoutComponent />
    </Suspense>
  );
}
