import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Building2, FileCheck2, Leaf } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { CtaBand } from "@/components/public/cta-band";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Legalitas & Sertifikasi",
  description:
    "Legalitas dan sertifikasi PT Bumi Surya Farm: badan hukum, Good Agricultural Practices (GAP), dan sertifikasi organik.",
};

const legal = [
  {
    title: "Badan Hukum",
    desc: "Perusahaan berbadan hukum dan menjalankan kegiatan usaha sesuai ketentuan yang berlaku.",
    icon: Building2,
  },
  {
    title: "Good Agricultural Practices (GAP)",
    desc: "Penerapan standar budidaya yang baik untuk menjaga kualitas produk dan kelestarian lahan.",
    icon: FileCheck2,
  },
  {
    title: "Sertifikasi Organik",
    desc: "Komitmen terhadap praktik pertanian organik yang berkelanjutan dan ramah lingkungan.",
    icon: Leaf,
  },
];

export default function LegalitasPage() {
  return (
    <>
      <PageHero
        eyebrow="Perusahaan"
        title="Legalitas & Sertifikasi"
        description="Perusahaan berbadan hukum dan memiliki sertifikasi Good Agricultural Practices (GAP) serta sertifikasi organik."
      />

      <section className="bg-[#FDFCF8]">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {legal.map((l) => (
              <article key={l.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-800">
                  <l.icon aria-hidden="true" className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-slate-900">{l.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-700">{l.desc}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-green-200 bg-green-50 p-6 sm:flex-row sm:items-start">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-green-800">
              <BadgeCheck aria-hidden="true" className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Verifikasi dokumen</h2>
              <p className="mt-1 text-sm leading-6 text-slate-700">
                Untuk keperluan verifikasi legalitas dan sertifikasi, silakan hubungi kami melalui halaman
                Kontak atau WhatsApp resmi.
              </p>
              <Button asChild className="mt-4 rounded-full">
                <Link href="/kontak">Hubungi Kami</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
