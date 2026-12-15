"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Trees,
  Wheat,
  Sprout,
  Map,
  CalendarClock,
  FileText,
  QrCode,
  ClipboardList,
  ScanLine,
  Settings,
  Leaf,
  House,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const perkebunanMenu = [
  { label: "Dashboard", href: "/perkebunan", icon: LayoutDashboard },
  { label: "Data Pohon", href: "/perkebunan/pohon", icon: Trees },
  { label: "Panen", href: "/perkebunan/panen", icon: Wheat },
  { label: "Bibit Dijual", href: "/perkebunan/bibit", icon: Sprout },
  { label: "Blok", href: "/perkebunan/blok", icon: Map },
  { label: "Jadwal", href: "/perkebunan/jadwal", icon: CalendarClock },
  { label: "Laporan", href: "/perkebunan/laporan", icon: FileText },
  { label: "Cetak QR", href: "/perkebunan/qr", icon: QrCode },
  { label: "Log Riwayat", href: "/perkebunan/riwayat", icon: ClipboardList },
  { label: "Scan Koreksi", href: "/perkebunan/scan", icon: ScanLine },
];

function NavItem({
  href,
  icon: Icon,
  label,
  onNavigate,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = href === "/perkebunan" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-10 items-center gap-2.5 rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2",
        active
          ? "bg-green-700 text-white"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
      )}
    >
      <Icon aria-hidden="true" className={cn("h-4 w-4 shrink-0", active ? "text-white" : "text-slate-500")} />
      {label}
    </Link>
  );
}

export function PerkebunanSidebar({
  onNavigate,
  showHubAdmin = true,
}: {
  onNavigate?: () => void;
  showHubAdmin?: boolean;
}) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link
          href="/perkebunan"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-700 text-white">
            <Leaf aria-hidden="true" className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-slate-900">PT Bumi Surya Farm</div>
            <div className="text-xs font-medium tracking-wider text-green-700">PERKEBUNAN</div>
          </div>
        </Link>
      </div>

      <nav aria-label="Navigasi modul perkebunan" className="flex-1 overflow-y-auto overscroll-contain px-4 py-5">
        <div className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
          Perkebunan
        </div>
        <div className="space-y-1">
          {perkebunanMenu.map((m) => (
            <NavItem key={m.href} {...m} onNavigate={onNavigate} />
          ))}
        </div>
      </nav>

      <div className="shrink-0 space-y-1 border-t border-slate-200 p-4">
        {showHubAdmin && (
          <Link
            href="/admin"
            onClick={onNavigate}
            className="flex min-h-10 items-center gap-2 rounded-full px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
          >
            <Settings aria-hidden="true" className="h-4 w-4" /> Hub Admin
          </Link>
        )}
        <Link
          href="/"
          onClick={onNavigate}
          className="flex min-h-10 items-center gap-2 rounded-full px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
        >
          <House aria-hidden="true" className="h-4 w-4" /> Ke Situs Publik
        </Link>
      </div>
    </div>
  );
}
