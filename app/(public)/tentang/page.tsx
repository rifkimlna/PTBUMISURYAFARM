import type { Metadata } from "next";
import Link from "next/link";
import {
  ClipboardList,
  Sprout,
  PackageCheck,
  QrCode,
  ScanLine,
  ShieldCheck,
  Trees,
} from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { CtaBand } from "@/components/public/cta-band";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description:
    "PT Bumi Surya Farm adalah perusahaan agro terintegrasi yang menggabungkan Agri-Management, Agri-Input, dan Agri-Output dengan traceability QR pohon.",
};

const pilar = [
  {
    title: "Agri-Management",
    desc: "Pengelolaan kebun terencana: blok, jadwal perawatan, panen, dan pencatatan data pohon yang rapi.",
    icon: ClipboardList,
  },
  {
    title: "Agri-Input",
    desc: "Penyediaan bibit dan sarana produksi yang tepat agar tanaman tumbuh sehat dan produktif.",
    icon: Sprout,
  },
  {
    title: "Agri-Output",
    desc: "Penanganan hasil panen dan jalur pemasaran yang menghubungkan kebun dengan pembeli.",
    icon: PackageCheck,
  },
];

const fakta = [
  { label: "Lahan dikelola", value: "120 Ha" },
  { label: "Cakupan blok", value: "Blok A–D" },
  { label: "Standar budidaya", value: "GAP & organik" },
  { label: "Identitas pohon", value: "QR per pohon" },
];

export default function TentangPage() {
  return (
    <>
      <PageHero
        eyebrow="Perusahaan"
        title="Tentang Kami"
        description="Perusahaan agro terintegrasi yang menggabungkan Agri-Management, Agri-Input, dan Agri-Output untuk mendukung pertanian presisi dari hulu ke hilir."
      />

      <section className="bg-[#FDFCF8]">
        <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.4fr_1fr] lg:gap-14 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-700">Siapa Kami</p>
            <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              Pertanian presisi dari hulu ke hilir.
            </h2>
            <div className="mt-4 space-y-4 text-sm leading-7 text-slate-700 sm:text-base">
              <p>
                PT Bumi Surya Farm mengelola perkebunan 120 Ha di Blok A–D dengan standar Good Agricultural
                Practices (GAP) dan sertifikasi organik. Kami menggabungkan praktik budidaya yang baik dengan
                teknologi pencatatan agar setiap keputusan di kebun didasarkan pada data.
              </p>
              <p>
                Setiap pohon memiliki ID digital yang dapat diverifikasi melalui scan QR tanpa perlu memasang
                aplikasi. Dengan cara ini, riwayat dan kondisi pohon mudah diperiksa oleh tim internal maupun
                pihak yang berkepentingan.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild className="rounded-full">
                <Link href="/visi">Lihat Visi &amp; Misi</Link>
              </Button>
              <Button asChild variant="outline" className="rounded-full">
                <Link href="/bibit">Jelajahi Katalog Bibit</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Sekilas Perusahaan</h2>
            <dl className="mt-4 divide-y divide-slate-100">
              {fakta.map((f) => (
                <div key={f.label} className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-sm text-slate-600">{f.label}</dt>
                  <dd className="text-sm font-semibold text-right text-slate-900">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-green-700">Tiga Pilar</p>
            <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              Rantai pertanian yang terintegrasi
            </h2>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {pilar.map((p) => (
              <article key={p.title} className="rounded-2xl border border-slate-200 bg-[#FDFCF8] p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-800">
                  <p.icon aria-hidden="true" className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{p.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700">{p.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#FDFCF8]">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid gap-8 rounded-3xl bg-slate-900 p-6 text-white sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-green-100">
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" /> Traceability
              </div>
              <h2 className="mt-4 text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                Setiap pohon punya ID digital.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-200 sm:text-base sm:leading-7">
                Cukup arahkan kamera ponsel ke QR pada label pohon. Halaman publik akan menampilkan varietas,
                blok, usia, tinggi, dan status pohon — tanpa aplikasi tambahan.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="rounded-full bg-white text-green-900 hover:bg-green-50">
                  <Link href="/scan">
                    <ScanLine aria-hidden="true" className="h-4 w-4" /> Scan QR Pohon
                  </Link>
                </Button>
              </div>
            </div>
            <ol className="space-y-3 text-sm">
              {[
                { icon: QrCode, text: "Scan QR atau masukkan ID pohon (contoh PHN-BLK-A01)." },
                { icon: Trees, text: "Lihat data pohon: varietas, blok, usia, dan tinggi." },
                { icon: ShieldCheck, text: "Verifikasi status dan foto lapangan bila tersedia." },
              ].map((s, i) => (
                <li key={s.text} className="flex items-start gap-3 rounded-2xl bg-white/5 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-green-200">
                    <s.icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span className="leading-6 text-slate-100">
                    <span className="mr-1 font-mono text-xs text-green-200">0{i + 1}.</span>
                    {s.text}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
