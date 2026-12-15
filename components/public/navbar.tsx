"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { COMPANY, waLink } from "@/lib/company";
import { cn } from "@/lib/utils";
import {
  Menu,
  X,
  ChevronDown,
  Building2,
  Users,
  FileCheck,
  Sprout,
  ScanLine,
  Award,
  Phone,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Sub = { label: string; href: string; desc: string; icon: LucideIcon };
type MenuItem = { label: string; href?: string; subs?: Sub[] };

const menus: MenuItem[] = [
  { label: "Beranda", href: "/" },
  {
    label: "Perusahaan",
    subs: [
      { label: "Tentang Kami", href: "/tentang", desc: "Profil & fokus usaha", icon: Building2 },
      { label: "Visi & Misi", href: "/visi", desc: "Tujuan berkelanjutan", icon: Award },
      { label: "Manajemen", href: "/manajemen", desc: "Struktur organisasi", icon: Users },
      { label: "Legalitas", href: "/legalitas", desc: "GAP & organik", icon: FileCheck },
    ],
  },
  { label: "Katalog Bibit", href: "/bibit" },
  { label: "Kontak", href: "/kontak" },
  { label: "Karir", href: "/karir" },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PublicNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openSub, setOpenSub] = useState<string | null>(null);
  const [desktopOpen, setDesktopOpen] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Tutup dropdown desktop saat klik di luar atau menekan Escape.
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setDesktopOpen(null);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setDesktopOpen((current) => {
        if (current) triggerRefs.current[current]?.focus();
        return null;
      });
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function handleMobileOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setOpenSub(null);
  }

  const activeClass = "bg-white/15 text-white";
  const idleClass = "text-green-50 hover:bg-white/10 hover:text-white";

  return (
    <>
      {/* Spacer agar konten tidak tertutup navbar fixed */}
      <div className="h-16" aria-hidden="true" />
      <header
        ref={navRef}
        className="fixed inset-x-0 top-0 z-40 w-full border-b border-green-900 bg-green-800 shadow-md"
      >
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-green-800"
          >
            <Image
              src="/logo.png"
              alt="PT Bumi Surya Farm"
              width={400}
              height={77}
              priority
              className="h-8 w-auto max-w-[160px] object-contain sm:h-9"
            />
          </Link>

          {/* Navigasi desktop */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
            {menus.map((m) => {
              if (!m.subs) {
                const active = isActivePath(pathname, m.href!);
                return (
                  <Link
                    key={m.label}
                    href={m.href!}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-green-800",
                      active ? activeClass : idleClass
                    )}
                  >
                    {m.label}
                  </Link>
                );
              }
              const isOpen = desktopOpen === m.label;
              const groupActive = m.subs.some((s) => isActivePath(pathname, s.href));
              const menuId = `desktop-menu-${m.label.toLowerCase().replace(/\s+/g, "-")}`;
              return (
                <div key={m.label} className="relative">
                  <button
                    ref={(el) => {
                      triggerRefs.current[m.label] = el;
                    }}
                    type="button"
                    onClick={() => setDesktopOpen(isOpen ? null : m.label)}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    aria-controls={menuId}
                    className={cn(
                      "flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-green-800",
                      isOpen || groupActive ? activeClass : idleClass
                    )}
                  >
                    {m.label}
                    <ChevronDown
                      aria-hidden="true"
                      className={cn("h-3.5 w-3.5 transition-transform", isOpen && "rotate-180")}
                    />
                  </button>
                  {isOpen && (
                    <div className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3">
                      <div
                        id={menuId}
                        className="w-[320px] rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_32px_rgba(16,24,40,0.16)]"
                      >
                        {m.subs.map((s) => {
                          const active = isActivePath(pathname, s.href);
                          return (
                            <Link
                              key={s.label}
                              href={s.href}
                              aria-current={active ? "page" : undefined}
                              onClick={() => setDesktopOpen(null)}
                              className={cn(
                                "flex gap-3 rounded-xl px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700",
                                active ? "bg-green-50" : "hover:bg-slate-50 active:bg-slate-100"
                              )}
                            >
                              <s.icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-slate-900">{s.label}</div>
                                <div className="text-xs text-slate-600">{s.desc}</div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <Link
              href="/scan"
              aria-current={isActivePath(pathname, "/scan") ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-green-800",
                isActivePath(pathname, "/scan") ? activeClass : idleClass
              )}
            >
              <ScanLine aria-hidden="true" className="h-4 w-4" /> Scan
            </Link>
            <Button
              asChild
              size="sm"
              className="h-9 rounded-full bg-white px-5 text-green-800 hover:bg-green-50 hover:text-green-900 focus-visible:ring-white"
            >
              <Link href="/login">Login</Link>
            </Button>
          </div>

          {/* Drawer mobile dengan Radix Dialog: focus trap, Escape, restore focus */}
          <DialogPrimitive.Root open={open} onOpenChange={handleMobileOpenChange}>
            <DialogPrimitive.Trigger asChild>
              <button
                type="button"
                aria-label="Buka menu navigasi"
                className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:bg-white/15 lg:hidden"
              >
                <Menu aria-hidden="true" className="h-5 w-5" />
              </button>
            </DialogPrimitive.Trigger>
            <DialogPrimitive.Portal>
              <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 motion-reduce:animate-none lg:hidden" />
              <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-[86vw] max-w-sm flex-col bg-white shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right data-[state=closed]:duration-200 data-[state=open]:duration-300 motion-reduce:animate-none lg:hidden">
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4">
                  <div>
                    <DialogPrimitive.Title className="text-base font-semibold tracking-tight text-slate-900">
                      Menu
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="text-xs text-slate-600">
                      Navigasi {COMPANY.name}
                    </DialogPrimitive.Description>
                  </div>
                  <DialogPrimitive.Close asChild>
                    <button
                      type="button"
                      aria-label="Tutup menu"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
                    >
                      <X aria-hidden="true" className="h-5 w-5" />
                    </button>
                  </DialogPrimitive.Close>
                </div>

                <nav aria-label="Navigasi seluler" className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
                  <ul className="space-y-1">
                    {menus.map((m) => {
                      if (!m.subs) {
                        const active = isActivePath(pathname, m.href!);
                        return (
                          <li key={m.label}>
                            <Link
                              href={m.href!}
                              onClick={() => setOpen(false)}
                              aria-current={active ? "page" : undefined}
                              className={cn(
                                "flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700",
                                active ? "bg-green-50 text-green-900" : "text-slate-700 hover:bg-slate-50"
                              )}
                            >
                              {m.label}
                            </Link>
                          </li>
                        );
                      }
                      const isOpenSub = openSub === m.label;
                      const subId = `mobile-sub-${m.label.toLowerCase().replace(/\s+/g, "-")}`;
                      return (
                        <li key={m.label}>
                          <button
                            type="button"
                            onClick={() => setOpenSub(isOpenSub ? null : m.label)}
                            aria-expanded={isOpenSub}
                            aria-controls={subId}
                            className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
                          >
                            {m.label}
                            <ChevronDown
                              aria-hidden="true"
                              className={cn("h-4 w-4 text-slate-500 transition-transform", isOpenSub && "rotate-180")}
                            />
                          </button>
                          {isOpenSub && (
                            <ul id={subId} className="mb-2 mt-1 space-y-1 pl-2">
                              {m.subs.map((s) => {
                                const active = isActivePath(pathname, s.href);
                                return (
                                  <li key={s.label}>
                                    <Link
                                      href={s.href}
                                      onClick={() => setOpen(false)}
                                      aria-current={active ? "page" : undefined}
                                      className={cn(
                                        "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700",
                                        active ? "bg-green-50" : "hover:bg-slate-50"
                                      )}
                                    >
                                      <s.icon aria-hidden="true" className="h-4 w-4 shrink-0 text-green-700" />
                                      <span className="min-w-0">
                                        <span className="block text-sm font-medium text-slate-900">{s.label}</span>
                                        <span className="block text-xs text-slate-600">{s.desc}</span>
                                      </span>
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <div className="shrink-0 space-y-2 border-t border-slate-200 p-4">
                  <a
                    href={waLink("Halo PT Bumi Surya Farm, saya ingin bertanya.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-green-200 bg-green-50 px-4 py-2 text-sm font-medium text-green-800 transition-colors hover:bg-green-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
                  >
                    <Phone aria-hidden="true" className="h-4 w-4" /> {COMPANY.whatsappDisplay}
                  </a>
                  <DialogPrimitive.Close asChild>
                    <Link
                      href="/scan"
                      className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full rounded-full")}
                    >
                      <ScanLine aria-hidden="true" className="h-4 w-4" /> Scan QR Pohon
                    </Link>
                  </DialogPrimitive.Close>
                  <DialogPrimitive.Close asChild>
                    <Link href="/login" className={cn(buttonVariants(), "h-11 w-full rounded-full")}>
                      Login
                    </Link>
                  </DialogPrimitive.Close>
                </div>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          </DialogPrimitive.Root>
        </div>
      </header>
    </>
  );
}
