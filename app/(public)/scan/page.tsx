import type { Metadata } from "next";
import { QrCode, ShieldCheck, Smartphone } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { ScanClient } from "@/components/public/scan-client";

export const metadata: Metadata = {
  title: "Scan QR Pohon",
  description:
    "Scan QR pada label pohon untuk melihat varietas, blok, usia, tinggi, dan status pohon PT Bumi Surya Farm. Tanpa aplikasi, langsung dari browser.",
};

const langkah = [
  {
    icon: QrCode,
    title: "Arahkan kamera ke QR",
    desc: "Izinkan akses kamera, lalu posisikan QR label pohon di dalam kotak pemindai.",
  },
  {
    icon: ShieldCheck,
    title: "Verifikasi data pohon",
    desc: "Halaman pohon menampilkan varietas, blok, usia, tinggi, dan status terkini.",
  },
  {
    icon: Smartphone,
    title: "Tanpa aplikasi",
    desc: "Cukup gunakan browser ponsel. Kamera tidak tersedia? Masukkan ID pohon secara manual.",
  },
];

export default function PublicScanPage() {
  return (
    <>
      <PageHero
        eyebrow="Traceability"
        title="Scan QR Pohon"
        description="Setiap pohon punya ID digital. Scan label QR atau masukkan ID pohon untuk melihat datanya — tanpa perlu memasang aplikasi."
      />

      <section className="bg-[#FDFCF8]">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-10 lg:px-8">
          <div className="order-2 space-y-4 lg:order-1">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">Cara memindai</h2>
            <ol className="space-y-3">
              {langkah.map((l, i) => (
                <li key={l.title} className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-800">
                    <l.icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      <span className="mr-1.5 font-mono text-xs text-green-700">0{i + 1}.</span>
                      {l.title}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{l.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="rounded-2xl border border-slate-200 bg-white/60 p-4 text-xs leading-5 text-slate-600">
              Contoh format ID pohon: <span className="font-mono font-semibold text-slate-800">PHN-BLK-A01</span>.
              Data yang tampil berasal dari catatan tim lapangan PT Bumi Surya Farm.
            </p>
          </div>

          <div className="order-1 lg:order-2">
            <ScanClient />
          </div>
        </div>
      </section>
    </>
  );
}
