"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  House,
  LogOut,
  Menu,
  ScanLine,
  Shield,
  Trees,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Perkebunan", href: "/perkebunan", icon: Trees },
  { label: "Keuangan", href: "/keuangan", icon: Wallet },
  { label: "Petugas", href: "/petugas/scan", icon: ScanLine },
  { label: "Karir", href: "/admin/karir", icon: Briefcase },
  { label: "Publik", href: "/", icon: House },
];

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin Keuangan",
  ADMIN_PERTANIAN: "Admin Perkebunan",
  PETUGAS_LAPANGAN: "Petugas Lapangan",
};

function NavLink({
  item,
  pathname,
  onNavigate,
  variant = "desktop",
}: {
  item: (typeof NAV)[number];
  pathname: string;
  onNavigate?: () => void;
  variant?: "desktop" | "mobile";
}) {
  const active =
    item.href !== "/" && (pathname === item.href || pathname.startsWith(item.href + "/"));
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : pathname === item.href ? "page" : undefined}
      className={cn(
        "inline-flex items-center gap-2 rounded-full font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2",
        variant === "desktop"
          ? "min-h-9 px-3 py-1.5 text-sm"
          : "min-h-11 w-full px-4 py-2.5 text-sm",
        active
          ? "bg-green-700 text-white"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      )}
    >
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" /> {item.label}
    </Link>
  );
}

export function AdminHubShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<{ nama: string; role: string } | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;

    // Sesi lokal hanya dibaca setelah mount agar render server & klien sama.
    try {
      const raw = localStorage.getItem("user");
      if (raw) setUser(JSON.parse(raw));
    } catch {}

    // Revalidasi sekali; 503 dibiarkan memakai sesi lokal (DB sedang down).
    fetch("/api/auth/me")
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (cancelled) return;
        if (j?.success) {
          const nextUser = j.data.user as { nama: string; role: string };
          setUser(nextUser);
          localStorage.setItem("user", JSON.stringify(nextUser));
          if (nextUser.role !== "SUPER_ADMIN") {
            if (nextUser.role === "ADMIN_PERTANIAN") router.replace("/perkebunan");
            else if (nextUser.role === "ADMIN") router.replace("/keuangan");
            else if (nextUser.role === "PETUGAS_LAPANGAN") router.replace("/petugas/scan");
            else router.replace("/login");
          }
        } else if (r.status !== 503) {
          localStorage.removeItem("user");
          router.replace("/login");
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.replace("/login");
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div className="min-h-screen overflow-x-hidden bg-[#FCFCFD]">
        <a href="#konten-admin" className="skip-link">
          Lewati ke konten utama
        </a>

        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex h-14 items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2">
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-ml-2 shrink-0 rounded-full lg:hidden"
                  aria-label="Buka menu navigasi"
                >
                  <Menu aria-hidden="true" className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <Link
                href="/admin"
                className="flex min-w-0 items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white">
                  <Shield aria-hidden="true" className="h-4 w-4" />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-sm font-semibold tracking-tight text-slate-900">
                    Super Admin Hub
                  </span>
                  <span className="block truncate text-xs font-medium tracking-wider text-slate-500">
                    PT BUMI SURYA FARM
                  </span>
                </span>
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {user && (
                <>
                  <div className="hidden text-right sm:block">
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
              )}
            </div>
          </div>

          <nav aria-label="Navigasi hub admin" className="hidden border-t border-slate-200 px-6 py-2 lg:block lg:px-8">
            <ul className="flex items-center gap-1.5">
              {NAV.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} pathname={pathname} />
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <SheetContent
          side="left"
          className="h-[100dvh] w-[86vw] max-w-[300px] gap-4 border-r border-slate-200 bg-white p-5 lg:hidden"
        >
          <SheetTitle>Menu Admin</SheetTitle>
          <SheetDescription>Navigasi hub super admin PT Bumi Surya Farm.</SheetDescription>
          <nav aria-label="Navigasi seluler hub admin">
            <ul className="space-y-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} pathname={pathname} onNavigate={() => setOpen(false)} variant="mobile" />
                </li>
              ))}
            </ul>
          </nav>
          {user && (
            <div className="mt-auto border-t border-slate-200 pt-4">
              <div className="px-1 text-sm font-semibold text-slate-900">{user.nama}</div>
              <div className="px-1 text-xs text-slate-600">{ROLE_LABEL[user.role] ?? user.role}</div>
              <Button
                variant="outline"
                onClick={logout}
                className="mt-3 w-full rounded-full"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" /> Keluar
              </Button>
            </div>
          )}
        </SheetContent>

        <main
          id="konten-admin"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1280px] p-4 focus:outline-none sm:p-6 lg:p-8 xl:p-10"
        >
          {children}
        </main>
      </div>
    </Sheet>
  );
}
