import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { hashPassword, signToken } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/mailer";
import { verifyReCaptcha } from "@/lib/recaptcha";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, password, recTokens } = body;

    // 1. Basic validation
    if (!name || !email || !password) {
      return NextResponse.json(
        { message: "Semua field (nama, email, password) wajib diisi." },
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

    // 3. Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: "Email sudah terdaftar. Silakan gunakan email lain." },
        { status: 400 }
      );
    }

    // 4. Hash password and save user
    const hashedPassword = hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "customer", // Default role
      },
    });

    // 5. Generate verification token (signed JWT token containing email)
    const verificationToken = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    // 6. Send verification email
    try {
      await sendVerificationEmail(user.email, user.name, verificationToken);
    } catch (mailError) {
      console.error("Gagal mengirim email verifikasi:", mailError);
      // We still register the user, but inform them about the email sending failure
      return NextResponse.json(
        { 
          message: "Akun berhasil dibuat, tetapi gagal mengirim email verifikasi. Silakan hubungi operator.",
          userId: user.id 
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      { 
        message: "Registrasi berhasil! Silakan cek email Anda untuk melakukan verifikasi akun.", 
        userId: user.id 
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan server saat mendaftar.", error: error?.message },
      { status: 500 }
    );
  }
}
