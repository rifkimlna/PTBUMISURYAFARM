"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Wallet,
  Package,
  Boxes,
  Leaf,
  BookOpen,
  Settings,
  Receipt,
  FileText,
  ShoppingBag,
  Banknote,
  Contact,
  Users,
  Briefcase,
  KeyRound,
  House,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const keuanganMenu = [
  { label: "Dashboard", href: "/keuangan", icon: LayoutDashboard },
  { label: "Kas & Bank", href: "/keuangan/kas", icon: Wallet },
  { label: "Penjualan", href: "/keuangan/penjualan", icon: Receipt },
  { label: "Pembelian", href: "/keuangan/pembelian", icon: ShoppingBag },
  { label: "Biaya", href: "/keuangan/biaya", icon: Banknote },
  { label: "Laporan", href: "/keuangan/laporan", icon: FileText },
];

const masterDataMenu = [
  { label: "Karyawan", href: "/keuangan/karyawan", icon: Users },
  { label: "Karir", href: "/keuangan/karir", icon: Briefcase },
  { label: "Kontak", href: "/keuangan/kontak", icon: Contact },
  { label: "Produk", href: "/keuangan/produk", icon: Boxes },
  { label: "Aset", href: "/keuangan/aset", icon: Package },
];

const pengaturanMenu = [
  { label: "Daftar Akun", href: "/keuangan/coa", icon: BookOpen },
  { label: "Akun Login", href: "/keuangan/akun", icon: KeyRound },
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
  const isRoot = href === "/keuangan";
  const active = isRoot ? pathname === href : pathname === href || pathname.startsWith(href + "/");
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

function SectionTitle({ title }: { title: string }) {
  return (
    <div className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{title}</div>
  );
}

export function KeuanganSidebar({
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
          href="/keuangan"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-700 text-white">
            <Leaf aria-hidden="true" className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-slate-900">PT Bumi Surya Farm</div>
            <div className="text-xs font-medium tracking-wider text-green-700">KEUANGAN</div>
          </div>
        </Link>
      </div>

      <nav aria-label="Navigasi modul keuangan" className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-5">
        <div>
          <SectionTitle title="Keuangan" />
          <div className="space-y-1">
            {keuanganMenu.map((m) => (
              <NavItem key={m.href} {...m} onNavigate={onNavigate} />
            ))}
          </div>
        </div>

        <div>
          <SectionTitle title="Data Master" />
          <div className="space-y-1">
            {masterDataMenu.map((m) => (
              <NavItem key={m.href} {...m} onNavigate={onNavigate} />
            ))}
          </div>
        </div>

        <div>
          <SectionTitle title="Pengaturan" />
          <div className="space-y-1">
            {pengaturanMenu.map((m) => (
              <NavItem key={m.href} {...m} onNavigate={onNavigate} />
            ))}
          </div>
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
