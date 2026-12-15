import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Target, CheckCircle2 } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { CtaBand } from "@/components/public/cta-band";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Visi & Misi",
  description:
    "Visi dan misi PT Bumi Surya Farm: menjadi perusahaan agro terintegrasi terdepan dengan pertanian presisi berkelanjutan.",
};

const misi = [
  {
    title: "Integrasi teknologi",
    desc: "Mengintegrasikan teknologi dalam rantai pertanian hulu–hilir.",
  },
  {
    title: "Pemberdayaan SDM",
    desc: "Memberdayakan petugas lapangan dan karyawan lokal.",
  },
  {
    title: "Kualitas & keberlanjutan",
    desc: "Menjaga kualitas produk dan keberlanjutan lingkungan.",
  },
];

export default function VisiPage() {
  return (
    <>
      <PageHero
        eyebrow="Perusahaan"
        title="Visi & Misi"
        description="Arah jangka panjang PT Bumi Surya Farm dan langkah-langkah yang kami tempuh untuk mewujudkannya."
      />

      <section className="bg-[#FDFCF8]">
        <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <article className="rounded-3xl border border-green-200 bg-white p-6 shadow-sm sm:p-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-800">
                <Compass aria-hidden="true" className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-green-800">Visi</h2>
            </div>
            <blockquote className="mt-5 text-xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-2xl sm:leading-snug">
              &ldquo;Menjadi perusahaan agro terintegrasi terdepan di Indonesia yang menghadirkan pertanian
              presisi berkelanjutan.&rdquo;
            </blockquote>
          </article>

          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-800">
                <Target aria-hidden="true" className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Misi</h2>
            </div>
            <ol className="mt-5 grid gap-4 md:grid-cols-3">
              {misi.map((m, i) => (
                <li key={m.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-green-700">0{i + 1}</span>
                    <CheckCircle2 aria-hidden="true" className="h-5 w-5 text-green-700" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{m.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{m.desc}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Ingin tahu lebih dekat tentang kami?</h2>
              <p className="mt-1 text-sm text-slate-600">Kenali struktur manajemen dan legalitas perusahaan.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" className="rounded-full">
                <Link href="/manajemen">Manajemen</Link>
              </Button>
              <Button asChild className="rounded-full">
                <Link href="/legalitas">Legalitas</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
