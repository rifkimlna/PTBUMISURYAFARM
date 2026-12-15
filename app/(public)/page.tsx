// Data publik di-cache 5 menit agar tidak query DB tiap request.
// Halaman admin tetap dynamic; ini hanya landing page.
export const revalidate = 300;

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/utils";
import { fotoBibit, waPesanBibit } from "@/lib/katalog-bibit";
import { ambilKatalogBibit } from "@/lib/katalog-server";
import { COMPANY, waLink } from "@/lib/company";
import { ScanLine, MessageCircle, Sprout } from "lucide-react";
import { StatItem } from "@/components/public/stat-counter";
import { VideoFacade } from "@/components/public/video-facade";
import { CtaBand } from "@/components/public/cta-band";

export default async function LandingPage() {
  let pohonCount = 0;
  let karyawanCount = 0;

  // Hitung statistik dan ambil katalog secara paralel.
  const [counts, katalog] = await Promise.all([
    (async () => {
      try {
        const [p, k] = await Promise.all([
          prisma.pohon.count(),
          prisma.kontak.count({ where: { tipe: "KARYAWAN" } }),
        ]);
        return { pohonCount: p, karyawanCount: k };
      } catch (e) {
        // Jangan telan error: kalau DB down, log ke Vercel/ArenHost agar kelihatan.
        console.error("[Landing] Gagal memuat statistik publik:", e);
        return { pohonCount: 0, karyawanCount: 0 };
      }
    })(),
    ambilKatalogBibit(3),
  ]);
  pohonCount = counts.pohonCount;
  karyawanCount = counts.karyawanCount;
  const { items: bibit, error: katalogError } = katalog;

  return (
    <div className="overflow-x-hidden bg-[#FDFCF8] text-slate-800">
      {/* ===== HERO ===== */}
      <section className="relative flex min-h-[520px] items-center justify-center overflow-hidden bg-slate-900 sm:min-h-[600px] lg:min-h-[640px]">
        <div className="absolute inset-0">
          <Image
            src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1600&q=70&auto=format&fit=crop&crop=center"
            alt="Hamparan hijau perkebunan tropis"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-slate-900/25" />
        </div>
        <div className="relative mx-auto w-full max-w-5xl px-4 py-20 text-center sm:px-6 sm:py-24 lg:px-8">
          <div className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-white backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-green-300 motion-safe:animate-pulse" aria-hidden="true" />
            TRACEABILITY • LIVE
          </div>
          <h1 className="mx-auto mt-5 max-w-3xl text-3xl font-bold leading-[1.08] tracking-tight text-white sm:mt-7 sm:text-5xl md:text-6xl">
            Pertanian presisi, dari hulu ke hilir.
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-white/90 sm:mt-5 sm:text-base sm:leading-7">
            Setiap pohon punya ID digital — scan QR untuk verifikasi, tanpa aplikasi.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:mt-9 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="h-12 w-full rounded-full bg-white px-8 font-semibold text-green-900 hover:bg-green-50 sm:w-auto"
            >
              <Link href="#produk">Jelajahi Produk</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 w-full rounded-full border-white/50 bg-transparent px-8 font-semibold text-white hover:border-white hover:bg-white/10 hover:text-white focus-visible:ring-white focus-visible:ring-offset-slate-900 sm:w-auto"
            >
              <Link href="/scan">
                <ScanLine aria-hidden="true" className="h-4 w-4" /> Scan QR
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ===== HEADLINE STATISTIK ===== */}
      <section className="bg-white">
        <div className="mx-auto max-w-5xl px-4 pb-6 pt-10 text-center sm:px-6 sm:pb-8 sm:pt-14 lg:px-8">
          <h2 className="text-base font-bold leading-snug tracking-tight text-green-900 sm:text-lg md:text-xl">
            Mengintegrasikan Teknologi dan Inovasi untuk Masa Depan Perkebunan Indonesia.
          </h2>
        </div>
      </section>

      {/* ===== STATISTIK ===== */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 lg:grid-cols-4">
            <div className="bg-white">
              <StatItem target={pohonCount} suffix="+" label="Pohon Terdata" />
            </div>
            <div className="bg-white">
              <StatItem target={120} suffix=" Ha" label="Lahan Dikelola" />
            </div>
            <div className="bg-white">
              <StatItem target={karyawanCount} suffix="+" label="Karyawan & Mitra" />
            </div>
            <div className="bg-white">
              <StatItem target={9} suffix="+" label="Komoditas Unggul" />
            </div>
          </div>
        </div>
      </section>

      {/* ===== COMPANY PROFILE (click-to-load video) ===== */}
      <section id="profil" className="scroll-mt-16 bg-green-800">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <div className="text-xs font-semibold tracking-[0.16em] text-green-200">COMPANY PROFILE</div>
            <h2 className="mt-3 text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl md:text-3xl">
              Company Profile PT Bumi Surya Farm 2026
            </h2>
            <p className="mt-4 text-sm leading-6 text-green-50 sm:leading-7">
              Sebagai pionir dalam industri agro terintegrasi di Indonesia, PT Bumi Surya Farm menyediakan
              solusi terintegrasi yang mencakup seluruh rantai pertanian, dari hulu hingga hilir, melalui
              pendekatan Agri-Management, Agri-Input, dan Agri-Output.
            </p>
          </div>
          <div className="mx-auto mt-8 max-w-3xl">
            <VideoFacade
              videoId="v9RQKL-zRkM"
              title="Company Profile PT Bumi Surya Farm"
            />
          </div>
        </div>
      </section>

      {/* ===== KATALOG BIBIT ===== */}
      <section id="produk" className="scroll-mt-16 bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto max-w-lg text-center">
            <span className="inline-block rounded-md bg-green-700 px-2.5 py-1 text-xs font-bold tracking-[0.16em] text-white">
              KATALOG BIBIT
            </span>
            <h2 className="mt-3 text-lg font-bold leading-tight tracking-tight text-slate-900 sm:text-2xl">
              Bibit Unggul, Siap Tanam
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Bibit unggul berkualitas, siap tanam untuk lahan Anda.
            </p>
          </div>

          {katalogError ? (
            <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
              <p className="text-sm font-semibold text-amber-900">Katalog bibit sedang tidak dapat dimuat.</p>
              <p className="mt-1 text-sm leading-6 text-amber-800">
                Silakan coba beberapa saat lagi atau hubungi kami langsung untuk ketersediaan bibit.
              </p>
              <div className="mt-4">
                <Button asChild className="rounded-full bg-green-700 hover:bg-green-800">
                  <a
                    href={waLink("Halo PT Bumi Surya Farm, saya ingin menanyakan ketersediaan bibit.")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle aria-hidden="true" className="h-4 w-4" /> Tanya via WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          ) : bibit.length === 0 ? (
            <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <Sprout aria-hidden="true" className="mx-auto h-8 w-8 text-green-700" />
              <p className="mt-3 text-sm font-semibold text-slate-900">Belum ada bibit yang dipublikasikan.</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Hubungi kami untuk informasi ketersediaan bibit terbaru.
              </p>
              <div className="mt-4">
                <Button asChild className="rounded-full bg-green-700 hover:bg-green-800">
                  <a
                    href={waLink("Halo PT Bumi Surya Farm, saya ingin menanyakan ketersediaan bibit.")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle aria-hidden="true" className="h-4 w-4" /> Tanya via WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          ) : (
            <div className="mx-auto mt-8 grid max-w-5xl grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 lg:gap-8">
              {bibit.map((b) => {
                const habis = b.status === "Habis";
                return (
                  <article
                    key={b.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50">
                      <Image
                        src={fotoBibit(b)}
                        alt={b.nama}
                        fill
                        sizes="(max-width: 640px) 50vw, 33vw"
                        className="object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                      <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900">{b.nama}</h3>
                      <div className="mt-auto flex flex-col gap-3 pt-3">
                        <span
                          className={`inline-flex w-fit items-center rounded-md px-2 py-1 text-xs font-bold tracking-wide text-white ${
                            habis
                              ? "bg-slate-600"
                              : b.status === "Stok Menipis"
                                ? "bg-amber-700"
                                : "bg-green-700"
                          }`}
                        >
                          {b.status.toUpperCase()}
                        </span>
                        <div className="text-base font-bold tabular-nums text-slate-900 sm:text-lg">
                          Rp {formatRupiah(b.harga)}
                          <span className="text-xs font-normal text-slate-600">/{b.satuan}</span>
                        </div>
                        {habis ? (
                          <span className="block rounded-full bg-slate-100 py-2 text-center text-xs font-semibold text-slate-600">
                            Stok Habis
                          </span>
                        ) : (
                          <a
                            href={waPesanBibit(b.nama, b.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 rounded-full bg-green-700 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
                          >
                            <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" /> Pesan via WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="mt-8 text-center sm:mt-10">
            <Button asChild className="rounded-full bg-green-700 px-8 text-white hover:bg-green-800">
              <Link href="/bibit">Lihat Semua Bibit</Link>
            </Button>
          </div>
        </div>
      </section>

      <CtaBand />
    </div>
  );
}
