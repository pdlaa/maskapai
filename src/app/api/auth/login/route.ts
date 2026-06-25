import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { comparePassword, signToken } from "@/lib/auth";
import { verifyReCaptcha } from "@/lib/recaptcha";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, recTokens } = body;

    // 1. Validation
    if (!email || !password) {
      return NextResponse.json(
        { message: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    // 2. Validate Google reCAPTCHA
    const isValidCaptcha = await verifyReCaptcha(recTokens);
    if (!isValidCaptcha) {
      return NextResponse.json(
        { message: "Verifikasi reCAPTCHA gagal. Anda terdeteksi sebagai bot." },
        { status: 400 }
      );
    }

    // 3. Find User
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json(
        { message: "Email atau password salah." },
        { status: 401 }
      );
    }

    // 4. Verify Email Status
    if (!user.email_verified_at) {
      return NextResponse.json(
        { message: "Email Anda belum diverifikasi. Silakan cek email masuk Anda untuk memverifikasi akun." },
        { status: 403 }
      );
    }

    // 5. Compare Password
    const isPasswordMatch = comparePassword(password, user.password);
    if (!isPasswordMatch) {
      return NextResponse.json(
        { message: "Email atau password salah." },
        { status: 401 }
      );
    }

    // 6. Sign JWT token
    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
    });

    // 7. Store JWT in Cookie
    const cookieStore = await cookies();
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    });

    return NextResponse.json({
      message: "Login berhasil!",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error: any) {
    console.error("Login error:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan server saat mencoba login.", error: error?.message },
      { status: 500 }
    );
  }
}
