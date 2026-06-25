"use strict";

import { Suspense } from "react";
import LoginForm from "./login-form";

export const metadata = {
  title: "Login - Maskapai Flight Booking System",
  description: "Masuk ke akun Anda untuk memesan tiket dan mengelola penerbangan.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        Memuat halaman login...
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
