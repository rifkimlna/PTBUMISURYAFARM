import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail } from "lucide-react";
import { COMPANY, waLink } from "@/lib/company";

const kolom = [
  {
    judul: "Perusahaan",
    links: [
      { label: "Tentang Kami", href: "/tentang" },
      { label: "Visi & Misi", href: "/visi" },
      { label: "Manajemen", href: "/manajemen" },
      { label: "Legalitas", href: "/legalitas" },
      { label: "Karir", href: "/karir" },
    ],
  },
  {
    judul: "Produk",
    links: [
      { label: "Katalog Bibit", href: "/bibit" },
      { label: "Traceability QR", href: "/scan" },
      { label: "Konsultasi Bibit", href: "/kontak" },
    ],
  },
  {
    judul: "Layanan",
    links: [
      { label: "Kontak", href: "/kontak" },
      { label: "Scan QR Pohon", href: "/scan" },
      { label: "Login Petugas", href: "/login" },
    ],
  },
];

const linkClass =
  "rounded-sm transition-colors hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-green-800";

export function PublicFooter() {
  return (
    <footer className="bg-green-800 text-white">
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="space-y-4 lg:col-span-2">
            <Link
              href="/"
              className="inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-green-800"
            >
              <Image
                src="/logo.png"
                alt="PT Bumi Surya Farm"
                width={400}
                height={77}
                className="h-8 w-auto max-w-[160px] object-contain"
              />
            </Link>
            <p className="max-w-xs text-sm leading-6 text-green-50">
              {COMPANY.name} — pengelolaan perkebunan 120 Ha (Blok A–D) dengan standar GAP &amp; organik,
              didukung traceability QR pohon.
            </p>
            <ul className="space-y-2.5 text-sm text-green-50">
              <li className="flex items-start gap-2.5">
                <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-green-200" />
                <span>{COMPANY.address}</span>
              </li>
              <li>
                <a
                  href={waLink("Halo PT Bumi Surya Farm, saya ingin bertanya.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center gap-2.5 ${linkClass}`}
                >
                  <Phone aria-hidden="true" className="h-4 w-4 shrink-0 text-green-200" />
                  {COMPANY.whatsappDisplay}
                </a>
              </li>
              <li>
                <a href={`mailto:${COMPANY.email}`} className={`flex items-center gap-2.5 break-all ${linkClass}`}>
                  <Mail aria-hidden="true" className="h-4 w-4 shrink-0 text-green-200" />
                  {COMPANY.email}
                </a>
              </li>
            </ul>
          </div>

          {/* Kolom link */}
          {kolom.map((k) => (
            <nav key={k.judul} aria-label={k.judul}>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-green-100">
                {k.judul}
              </h2>
              <ul className="space-y-2 text-sm text-green-50">
                {k.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className={linkClass}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/20 pt-6 text-xs text-green-100 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {COMPANY.name}. Seluruh hak cipta.</span>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/kontak" className={linkClass}>
              Kontak
            </Link>
            <Link href="/bibit" className={linkClass}>
              Katalog Bibit
            </Link>
            <Link href="/login" className={linkClass}>
              Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
