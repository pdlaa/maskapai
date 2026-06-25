import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("token");

    return NextResponse.json({ message: "Logout berhasil!" });
  } catch (error) {
    return NextResponse.json({ message: "Gagal melakukan logout" }, { status: 500 });
  }
}
