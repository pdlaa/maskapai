"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Script from "next/script";

declare global {
  interface Window {
    grecaptcha: any;
    onloadRecaptchaCallback: () => void;
  }
}

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [captchaLoaded, setCaptchaLoaded] = useState(false);
  const widgetIdRef = useRef<number | null>(null);

  // Check query params for verification success/failure
  useEffect(() => {
    const verified = searchParams.get("verified");
    const err = searchParams.get("error");
    if (verified === "true") {
      setSuccess("Email Anda berhasil diverifikasi! Silakan login.");
    } else if (verified === "false" && err) {
      setError(err);
    }
  }, [searchParams]);

  // Clean up and initialize reCAPTCHA
  useEffect(() => {
    window.onloadRecaptchaCallback = () => {
      setCaptchaLoaded(true);
    };

    return () => {
      // Clean up global callback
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

    if (!email || !password) {
      setError("Silakan isi semua field.");
      return;
    }

    if (!captchaToken) {
      setError("Silakan selesaikan tantangan reCAPTCHA.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, recTokens: captchaToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal masuk ke sistem.");
      }

      setSuccess("Login berhasil! Mengalihkan...");

      // Redirect based on role
      setTimeout(() => {
        const role = data.user?.role;
        if (role === "admin" || role === "staff") {
          router.push("/admin");
        } else if (role === "manager") {
          router.push("/manager");
        } else {
          router.push("/");
        }
        router.refresh();
      }, 1000);
    } catch (err: any) {
      setError(err.message);
      // Reset captcha widget on failure so user can try again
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
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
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
                d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 009 11.5c0-.733.056-1.45.163-2.153m1.5-2.23a13.96 13.96 0 00-3.189-3.656m1.34 12.42c-.22.428-.493.834-.816 1.21m-2.107-5.42c.18.44.39.865.628 1.272m3.57-2.755A13.97 13.97 0 0012 2.25c.43 0 .85.04 1.25.121m1.395 5.51c-.204-.467-.446-.91-.718-1.32C13.14 5.378 11.66 4.5 10 4.5c-1.66 0-3.14.878-4.228 2.214m8.455 8.455a13.93 13.93 0 01-2.225 3.167m-3.42-3.42a13.945 13.945 0 004.678-4.577m0 0a13.957 13.957 0 013.34 5.257"
              />
            </svg>
          </div>
          <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-white">
            Selamat Datang Kembali
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Masuk untuk mengakses layanan penerbangan terbaik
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
                className="relative block w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-3 text-white placeholder-zinc-500 focus:z-10 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 sm:text-sm"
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
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="relative block w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-3 text-white placeholder-zinc-500 focus:z-10 focus:border-blue-500 focus:outline-hidden focus:ring-1 focus:ring-blue-500 sm:text-sm"
                placeholder="Kata Sandi"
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
              className="group relative flex w-full justify-center rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:from-blue-500 hover:to-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Masuk...
                </div>
              ) : (
                "Masuk Ke Akun"
              )}
            </button>
          </div>
        </form>

        <div className="text-center text-sm text-zinc-400">
          Belum punya akun?{" "}
          <button
            onClick={() => router.push("/register")}
            className="font-medium text-blue-400 hover:text-blue-300 transition-colors"
          >
            Daftar Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}
