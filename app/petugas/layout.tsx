"use client";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, LogOut, Sprout } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin Keuangan",
  ADMIN_PERTANIAN: "Admin Perkebunan",
  PETUGAS_LAPANGAN: "Petugas Lapangan",
};

export default function PetugasLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<{ nama: string; role: string; email: string } | null>(null);
  const [dbDown, setDbDown] = useState(false);

  // Fetch user for display only - auth is enforced by middleware
  useEffect(() => {
    let cancelled = false;
    async function fetchUser() {
      try {
        const r = await fetch("/api/auth/me");
        const j = await r.json().catch(() => null);
        if (cancelled || !j?.success) return;
        setUser(j.data.user);
        localStorage.setItem("user", JSON.stringify(j.data.user));
        if (j.data?.dbDown) setDbDown(true);
      } catch {
        // Silently fail - middleware handles auth
      }
    }
    fetchUser();
    return () => {
      cancelled = true;
    };
  }, []);

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.replace("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFCFD]">
      <a href="#konten-petugas" className="skip-link">
        Lewati ke konten utama
      </a>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 sm:px-6">
        <Link
          href="/petugas/scan"
          className="flex shrink-0 items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-700 text-white">
            <Sprout aria-hidden="true" className="h-4 w-4" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-slate-900">Petugas Lapangan</span>
            <span className="block text-xs font-medium tracking-wider text-green-700">PT BST</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {user && (
            <div className="hidden text-right sm:block">
              <div className="max-w-[140px] truncate text-xs font-semibold leading-tight text-slate-900">
                {user.nama}
              </div>
              <div className="max-w-[140px] truncate text-xs leading-tight text-slate-600">
                {ROLE_LABEL[user.role] ?? user.role}
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={logout}
            aria-label={user ? `Keluar dari akun ${user.nama}` : "Keluar"}
            title="Keluar"
          >
            <LogOut aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>
      </header>
      <main id="konten-petugas" tabIndex={-1} className="mx-auto w-full max-w-[720px] flex-1 p-4 focus:outline-none sm:p-6">
        {dbDown && (
          <div role="alert" className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <div>
              <div className="text-sm font-semibold text-red-900">Database tidak terhubung — data mungkin kosong.</div>
              <div className="mt-0.5 text-xs leading-5 text-red-800">
                Periksa konfigurasi DATABASE_URL lalu muat ulang. Sesi login tetap dipertahankan.
              </div>
            </div>
          </div>
        )}
        {children}
      </main>
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-600">
        Petugas Lapangan — Scan QR pohon untuk memperbarui data.
      </footer>
    </div>
  );
}
