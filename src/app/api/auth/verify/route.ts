import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  const loginRedirectUrl = (verified: boolean, errorMsg?: string) => {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    if (verified) {
      return NextResponse.redirect(`${baseUrl}/login?verified=true`);
    } else {
      return NextResponse.redirect(
        `${baseUrl}/login?verified=false&error=${encodeURIComponent(errorMsg || "Link verifikasi tidak valid atau kedaluwarsa.")}`
      );
    }
  };

  if (!token) {
    return loginRedirectUrl(false, "Token verifikasi tidak ditemukan.");
  }

  try {
    // 1. Verify token
    const decoded = verifyToken(token);
    if (!decoded || !decoded.email) {
      return loginRedirectUrl(false, "Token verifikasi tidak valid atau kedaluwarsa.");
    }

    // 2. Find user
    const user = await prisma.user.findUnique({
      where: { email: decoded.email },
    });

    if (!user) {
      return loginRedirectUrl(false, "User tidak ditemukan.");
    }

    if (user.email_verified_at) {
      return loginRedirectUrl(true); // Already verified
    }

    // 3. Update user as verified
    await prisma.user.update({
      where: { id: user.id },
      data: { email_verified_at: new Date() },
    });

    return loginRedirectUrl(true);
  } catch (error: any) {
    console.error("Verification error:", error);
    return loginRedirectUrl(false, "Terjadi kesalahan server saat memverifikasi email.");
  }
}

// In case they post verification details from a form
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json({ message: "Token verifikasi wajib diisi." }, { status: 400 });
    }

    const decoded = verifyToken(token);
    if (!decoded || !decoded.email) {
      return NextResponse.json({ message: "Token verifikasi tidak valid atau kedaluwarsa." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: decoded.email },
    });

    if (!user) {
      return NextResponse.json({ message: "User tidak ditemukan." }, { status: 400 });
    }

    if (user.email_verified_at) {
      return NextResponse.json({ message: "Email sudah terverifikasi sebelumnya." }, { status: 200 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { email_verified_at: new Date() },
    });

    return NextResponse.json({ message: "Email berhasil diverifikasi." }, { status: 200 });
  } catch (error: any) {
    console.error("Verification POST error:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan server saat memverifikasi email." },
      { status: 500 }
    );
  }
}
