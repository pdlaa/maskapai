import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import AdminSidebar from "./sidebar";

export const metadata = {
  title: "Admin Panel - Maskapai Flight Booking System",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) {
    redirect("/login");
  }

  const decoded = verifyToken(token);
  if (!decoded || (decoded.role !== "admin" && decoded.role !== "staff")) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen w-full bg-zinc-950 text-zinc-100 font-sans">
      {/* Navigation Sidebar */}
      <AdminSidebar user={decoded} />

      {/* Main Content Wrapper */}
      <div className="flex flex-1 flex-col overflow-x-hidden min-h-screen bg-radial from-zinc-900 via-zinc-950 to-black">
        <header className="flex h-16 items-center justify-between border-b border-zinc-800 px-8 backdrop-blur-md bg-zinc-950/40">
          <div>
            <h1 className="text-lg font-semibold text-white">Sistem Manajemen Penerbangan</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex flex-col text-right">
              <span className="text-sm font-medium text-white">{decoded.name}</span>
              <span className="text-xs text-zinc-500 uppercase tracking-wider">{decoded.role}</span>
            </div>
            <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-white text-sm">
              {decoded.name.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
