"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, ChevronRight, ExternalLink, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { KeuanganSidebar } from "@/components/admin/sidebar-keuangan";
import { PerkebunanSidebar } from "@/components/admin/sidebar-perkebunan";
import { cn } from "@/lib/utils";

type ModuleKey = "keuangan" | "perkebunan";

const MODULE_CONFIG: Record<
  ModuleKey,
  { title: string; href: string; description: string }
> = {
  keuangan: {
    title: "Keuangan",
    href: "/keuangan",
    description: "Navigasi modul keuangan PT Bumi Surya Farm",
  },
  perkebunan: {
    title: "Perkebunan",
    href: "/perkebunan",
    description: "Navigasi modul perkebunan PT Bumi Surya Farm",
  },
};

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin Keuangan",
  ADMIN_PERTANIAN: "Admin Perkebunan",
  PETUGAS_LAPANGAN: "Petugas Lapangan",
};

const SEGMENT_LABEL: Record<string, string> = {
  keuangan: "Keuangan",
  perkebunan: "Perkebunan",
  kas: "Kas & Bank",
  penjualan: "Penjualan",
  pembelian: "Pembelian",
  biaya: "Biaya",
  laporan: "Laporan",
  karyawan: "Karyawan",
  karir: "Karir",
  kontak: "Kontak",
  produk: "Produk",
  aset: "Aset",
  coa: "Daftar Akun",
  akun: "Akun Login",
  pohon: "Data Pohon",
  panen: "Panen",
  bibit: "Bibit Dijual",
  blok: "Blok",
  jadwal: "Jadwal",
  qr: "Cetak QR",
  riwayat: "Log Riwayat",
  scan: "Scan Koreksi",
  tambah: "Tambah",
  baru: "Baru",
  ubah: "Ubah",
  edit: "Ubah",
  kirim: "Kirim",
  terima: "Terima",
  setor: "Setor",
  transfer: "Transfer",
  faktur: "Faktur",
  dokumen: "Dokumen",
  pemesanan: "Pemesanan",
  penawaran: "Penawaran",
  pengiriman: "Pengiriman",
  permintaan: "Permintaan",
};

// Hanya prefix yang benar-benar punya halaman yang dijadikan tautan breadcrumb.
const LINKABLE_PREFIXES = new Set([
  "/keuangan",
  "/keuangan/kas",
  "/keuangan/penjualan",
  "/keuangan/pembelian",
  "/keuangan/biaya",
  "/keuangan/laporan",
  "/keuangan/karyawan",
  "/keuangan/karir",
  "/keuangan/kontak",
  "/keuangan/produk",
  "/keuangan/aset",
  "/keuangan/coa",
  "/keuangan/akun",
  "/perkebunan",
  "/perkebunan/pohon",
  "/perkebunan/panen",
  "/perkebunan/bibit",
  "/perkebunan/blok",
  "/perkebunan/jadwal",
  "/perkebunan/laporan",
  "/perkebunan/qr",
  "/perkebunan/riwayat",
  "/perkebunan/scan",
]);

function safeDecode(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function formatSegment(segment: string) {
  const key = segment.toLowerCase();
  if (SEGMENT_LABEL[key]) return SEGMENT_LABEL[key];
  // ID / kode (mis. PHN-BLK-A01, INV-001) ditampilkan apa adanya.
  if (/[0-9]/.test(segment) || /^[A-Z0-9_-]+$/.test(segment)) return segment;
  return segment
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function AdminShell({ module, children }: { module: ModuleKey; children: React.ReactNode }) {
  const config = MODULE_CONFIG[module];
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<{ nama: string; role: string } | null>(null);
  const [dbDown, setDbDown] = useState(false);

  // Fetch user for display only - auth is enforced by middleware.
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
        // Diamkan - middleware menangani autentikasi.
      }
    }
    fetchUser();
    return () => {
      cancelled = true;
    };
  }, []);

  const breadcrumb = useMemo(() => {
    const segments = (pathname || "/").split("/").filter(Boolean).map(safeDecode);
    return segments.map((seg, i) => ({
      path: "/" + segments.slice(0, i + 1).join("/"),
      label: formatSegment(seg),
    }));
  }, [pathname]);

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // tetap lanjut keluar
    }
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.replace("/login");
  }

  const Sidebar = module === "keuangan" ? KeuanganSidebar : PerkebunanSidebar;
  const showHubAdmin = user?.role === "SUPER_ADMIN";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div className="min-h-screen overflow-x-hidden bg-[#FCFCFD]">
        <a href="#konten-admin" className="skip-link">
          Lewati ke konten utama
        </a>

        <aside className="fixed left-0 top-0 z-30 hidden h-screen w-[256px] border-r border-slate-200 bg-white lg:block">
          <Sidebar showHubAdmin={showHubAdmin} />
        </aside>

        <SheetContent
          side="left"
          className="h-[100dvh] w-[86vw] max-w-[300px] gap-0 border-r border-slate-200 bg-white p-0 lg:hidden"
        >
          <SheetTitle className="sr-only">Menu {config.title}</SheetTitle>
          <SheetDescription className="sr-only">{config.description}</SheetDescription>
          <div className="h-full flex-1 overflow-y-auto overscroll-contain">
            <Sidebar onNavigate={() => setOpen(false)} showHubAdmin={showHubAdmin} />
          </div>
        </SheetContent>

        <div className="min-w-0 lg:pl-[256px]">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-1 sm:gap-2">
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-ml-1 shrink-0 rounded-full lg:hidden"
                  aria-label="Buka menu navigasi"
                >
                  <Menu aria-hidden="true" className="h-5 w-5" />
                </Button>
              </SheetTrigger>

              <nav aria-label="Breadcrumb" className="min-w-0">
                <ol className="flex min-w-0 items-center gap-1.5 text-sm">
                  {breadcrumb.map((item, idx) => {
                    const isLast = idx === breadcrumb.length - 1;
                    const isFirst = idx === 0;
                    const canLink = !isLast && LINKABLE_PREFIXES.has(item.path);
                    return (
                      <li
                        key={item.path}
                        className={cn(
                          "flex min-w-0 items-center gap-1.5",
                          !isFirst && !isLast && "hidden sm:flex"
                        )}
                      >
                        {idx > 0 && (
                          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        )}
                        {isLast ? (
                          <span
                            aria-current="page"
                            className="max-w-[52vw] truncate font-semibold text-slate-900 sm:max-w-[240px]"
                          >
                            {item.label}
                          </span>
                        ) : canLink ? (
                          <Link
                            href={item.path}
                            className="rounded-sm whitespace-nowrap text-slate-600 underline-offset-4 transition-colors hover:text-green-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
                          >
                            {item.label}
                          </Link>
                        ) : (
                          <span className="whitespace-nowrap text-slate-600">{item.label}</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Link
                href="/"
                className="hidden min-h-9 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 md:inline-flex"
              >
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" /> Lihat Situs
              </Link>

              {user ? (
                <>
                  <div className="hidden min-w-0 text-right sm:block">
                    <div className="max-w-[140px] truncate text-xs font-semibold leading-tight text-slate-900">
                      {user.nama}
                    </div>
                    <div className="max-w-[140px] truncate text-xs leading-tight text-slate-600">
                      {ROLE_LABEL[user.role] ?? user.role}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    onClick={logout}
                    aria-label={`Keluar dari akun ${user.nama}`}
                    title="Keluar"
                  >
                    <LogOut aria-hidden="true" className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <Button asChild variant="outline" size="sm" className="rounded-full">
                  <Link href="/login">Masuk</Link>
                </Button>
              )}
            </div>
          </header>

          <main
            id="konten-admin"
            tabIndex={-1}
            className="mx-auto w-full min-w-0 max-w-[1280px] p-4 focus:outline-none sm:p-6 lg:p-8"
          >
            {dbDown && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
              >
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                <div>
                  <div className="text-sm font-semibold text-red-900">
                    Database tidak terhubung — data mungkin kosong.
                  </div>
                  <div className="mt-0.5 text-xs leading-5 text-red-800">
                    Periksa konfigurasi DATABASE_URL lalu muat ulang. Sesi login tetap dipertahankan.
                  </div>
                </div>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </Sheet>
  );
}
