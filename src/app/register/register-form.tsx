"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";

export default function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [captchaLoaded, setCaptchaLoaded] = useState(false);
  const widgetIdRef = useRef<number | null>(null);

  useEffect(() => {
    window.onloadRecaptchaCallback = () => {
      setCaptchaLoaded(true);
    };

    return () => {
      delete (window as any).onloadRecaptchaCallback;
    };
  }, []);

  useEffect(() => {
    if (captchaLoaded && window.grecaptcha) {
      try {
        const container = document.getElementById("recaptcha-container");
        if (container && container.innerHTML === "") {
          widgetIdRef.current = window.grecaptcha.render("recaptcha-container", {
            sitekey: process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI",
            theme: "dark",
            callback: (token: string) => {
              setCaptchaToken(token);
              setError("");
            },
            "expired-callback": () => {
              setCaptchaToken("");
            },
          });
        }
      } catch (err) {
        console.error("reCAPTCHA rendering error:", err);
      }
    }
  }, [captchaLoaded]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name || !email || !password) {
      setError("Silakan isi semua field.");
      return;
    }

    if (!captchaToken) {
      setError("Silakan selesaikan tantangan reCAPTCHA.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, recTokens: captchaToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal melakukan registrasi.");
      }

      setSuccess("Registrasi berhasil! Silakan cek email masuk Anda untuk memverifikasi akun.");
      
      // Clear inputs
      setName("");
      setEmail("");
      setPassword("");
      if (window.grecaptcha && widgetIdRef.current !== null) {
        window.grecaptcha.reset(widgetIdRef.current);
      }
      setCaptchaToken("");
    } catch (err: any) {
      setError(err.message);
      if (window.grecaptcha && widgetIdRef.current !== null) {
        window.grecaptcha.reset(widgetIdRef.current);
        setCaptchaToken("");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-radial from-zinc-900 to-zinc-950 px-4 py-12 text-zinc-100 sm:px-6 lg:px-8 font-sans">
      <Script
        src="https://www.google.com/recaptcha/api.js?onload=onloadRecaptchaCallback&render=explicit"
        async
        defer
      />

      <div className="w-full max-w-md space-y-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 shadow-2xl backdrop-blur-md">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-400">
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
              />
            </svg>
          </div>
          <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-white">
            Daftar Akun Baru
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Mulai memesan tiket penerbangan dengan cepat & mudah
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

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4 rounded-md">
            <div>
              <label htmlFor="fullname" className="sr-only">
                Nama Lengkap
              </label>
              <input
                id="fullname"
                name="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="relative block w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-3 text-white placeholder-zinc-500 focus:z-10 focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                placeholder="Nama Lengkap"
              />
            </div>
            <div>
              <label htmlFor="email-address" className="sr-only">
                Email
              </label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="relative block w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-3 text-white placeholder-zinc-500 focus:z-10 focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                placeholder="Alamat Email"
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="relative block w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-3 text-white placeholder-zinc-500 focus:z-10 focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                placeholder="Kata Sandi (Min. 6 Karakter)"
              />
            </div>
          </div>

          <div className="flex items-center justify-center py-2">
            <div id="recaptcha-container" className="g-recaptcha"></div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative flex w-full justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:from-indigo-500 hover:to-purple-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Mendaftar...
                </div>
              ) : (
                "Daftar Akun"
              )}
            </button>
          </div>
        </form>

        <div className="text-center text-sm text-zinc-400">
          Sudah memiliki akun?{" "}
          <button
            onClick={() => router.push("/login")}
            className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Masuk Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}
