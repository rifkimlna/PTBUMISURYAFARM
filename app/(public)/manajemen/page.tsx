import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, Trees, Users } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { CtaBand } from "@/components/public/cta-band";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Manajemen",
  description:
    "Struktur manajemen PT Bumi Surya Farm: direktur, manajer perkebunan, dan koordinator lapangan yang berpengalaman.",
};

const tim = [
  {
    peran: "Direktur",
    fokus: "Menetapkan arah strategis, kemitraan, dan tata kelola perusahaan.",
    icon: Briefcase,
  },
  {
    peran: "Manajer Perkebunan",
    fokus: "Mengawasi operasional blok, panen, dan penerapan standar budidaya.",
    icon: Trees,
  },
  {
    peran: "Koordinator Lapangan",
    fokus: "Mengkoordinasi petugas lapangan serta pendataan dan perawatan pohon.",
    icon: Users,
  },
];

export default function ManajemenPage() {
  return (
    <>
      <PageHero
        eyebrow="Perusahaan"
        title="Manajemen"
        description="Tim manajemen PT Bumi Surya Farm terdiri dari direktur, manajer perkebunan, dan koordinator lapangan yang berpengalaman."
      />

      <section className="bg-[#FDFCF8]">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-700">Struktur Organisasi</p>
            <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              Peran utama dalam pengelolaan kebun
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-700 sm:text-base">
              Setiap fungsi memiliki tanggung jawab yang jelas agar operasional kebun, data pohon, dan
              pelaporan berjalan konsisten.
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {tim.map((t) => (
              <article key={t.peran} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-800">
                  <t.icon aria-hidden="true" className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{t.peran}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700">{t.fokus}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Butuh informasi untuk kerja sama?</h2>
              <p className="mt-1 text-sm text-slate-600">
                Sampaikan kebutuhan Anda melalui halaman kontak atau WhatsApp resmi kami.
              </p>
            </div>
            <Button asChild className="shrink-0 rounded-full">
              <Link href="/kontak">Hubungi Kami</Link>
            </Button>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
