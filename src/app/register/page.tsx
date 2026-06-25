"use strict";

import { Suspense } from "react";
import RegisterForm from "./register-form";

export const metadata = {
  title: "Daftar Akun - Maskapai Flight Booking System",
  description: "Buat akun baru untuk memesan tiket dan mengelola detail perjalanan Anda.",
};

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        Memuat halaman pendaftaran...
      </div>
    }>
      <RegisterForm />
    </Suspense>
  );
}
