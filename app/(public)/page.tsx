// Data publik di-cache 5 menit agar tidak query DB tiap request.
// Halaman admin tetap dynamic; ini hanya landing page.
export const revalidate = 300;

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { hitungStokSaatIni, tentukanStatusStok } from "@/lib/persediaan";
import { formatRupiah } from "@/lib/utils";
import { fotoBibit, waPesanBibit, BIBIT_CONTOH, type KatalogBibit } from "@/lib/katalog-bibit";
import { ScanLine, MessageCircle, MapPin, Phone, Mail, Users } from "lucide-react";
import { StatItem } from "@/components/public/stat-counter";

export default async function LandingPage() {
  // Parallel fetches to keep first load fast
  let pohonCount = 0;
  let karyawanCount = 0;
  let bibit: KatalogBibit[] = [];

  try {
    const [p, k, rows] = await Promise.all([
      prisma.pohon.count(),
      prisma.kontak.count({ where: { tipe: "KARYAWAN" } }),
      prisma.persediaanBarang.findMany({
        where: { kategori: "Bibit/Benih" },
        orderBy: { createdAt: "desc" },
        take: 3,
      }),
    ]);
    pohonCount = p;
    karyawanCount = k;

    const agg = rows.length
      ? await prisma.riwayatStok.groupBy({
          by: ["barangId", "jenis"],
          where: { barangId: { in: rows.map((r) => r.id) } },
          _sum: { jumlah: true },
        })
      : [];
    bibit = rows.map((b) => {
      const masuk = agg.find((a) => a.barangId === b.id && a.jenis === "MASUK")?._sum.jumlah ?? 0;
      const keluar = agg.find((a) => a.barangId === b.id && a.jenis === "KELUAR")?._sum.jumlah ?? 0;
      const stok = hitungStokSaatIni(b.stokAwal, [
        { jenis: "MASUK", jumlah: masuk },
        { jenis: "KELUAR", jumlah: keluar },
      ]);
      return {
        id: b.id,
        nama: b.namaBarang,
        harga: b.hargaJual == null ? Number(b.hargaSatuan) : Number(b.hargaJual),
        satuan: b.satuan,
        stok,
        fotoUrl: b.fotoUrl,
        keterangan: b.keterangan,
        status: tentukanStatusStok(stok),
      };
    });
  } catch (e) {
    // Jangan telan error: kalau DB down, log ke Vercel/ArenHost agar kelihatan.
    console.error("[Landing] Gagal memuat data publik:", e);
  }
  if (!bibit.length) bibit = BIBIT_CONTOH;

  return (
    <div className="bg-[#FDFCF8] text-slate-800 overflow-x-hidden">
      {/* ===== HERO ===== */}
      <section className="relative min-h-[520px] sm:min-h-[600px] lg:min-h-[680px] flex items-center justify-center overflow-hidden bg-slate-900">
        <div className="absolute inset-0">
          <Image
            src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1600&q=70&auto=format&fit=crop&crop=center"
            alt="Perkebunan PT Bumi Surya Farm"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/50 to-slate-900/20" />
        </div>
        <div className="relative mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-20 sm:py-24 text-center">
          <div className="inline-flex items-center justify-center gap-2 rounded-full bg-white/10 backdrop-blur px-4 py-1.5 text-xs font-medium tracking-wide text-white border border-white/15">
            <span className="h-2 w-2 rounded-full bg-green-300 animate-pulse" />
            TRACEABILITY • LIVE
          </div>
          <h1 className="mt-5 sm:mt-7 mx-auto max-w-3xl text-3xl sm:text-5xl md:text-6xl leading-[1.05] tracking-tight font-bold text-white">
            Pertanian presisi, dari hulu ke hilir.
          </h1>
          <p className="mt-4 sm:mt-5 mx-auto max-w-lg text-sm sm:text-base leading-6 sm:leading-7 text-white/80">
            Setiap pohon punya ID digital — scan QR untuk verifikasi, tanpa aplikasi.
          </p>
          <div className="mt-7 sm:mt-9 flex flex-col sm:flex-row justify-center gap-3">
            <Link href="#produk" className="w-full sm:w-auto">
              <Button size="lg" className="rounded-full bg-white text-green-900 hover:bg-green-50 px-8 py-6 text-sm font-semibold w-full sm:w-auto">
                Jelajahi Produk
              </Button>
            </Link>
            <Link href="/scan" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="rounded-full px-8 py-6 text-sm font-semibold bg-transparent border-white/40 text-white hover:bg-white/10 hover:text-white w-full sm:w-auto">
                <ScanLine className="h-4 w-4" /> Scan QR
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ===== HEADLINE STATISTIK ===== */}
      <section className="bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-6 sm:pb-8 text-center">
          <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-tight leading-snug text-green-900">
            Mengintegrasikan Teknologi dan Inovasi untuk Masa Depan Perkebunan Indonesia.
          </h2>
        </div>
      </section>

      {/* ===== STATISTIK ===== */}
      <section className="border-b border-slate-100 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-100 border-y border-slate-100 rounded-xl overflow-hidden">
            <div className="bg-white"><StatItem target={pohonCount} suffix="+" label="Pohon Terdata" /></div>
            <div className="bg-white"><StatItem target={120} suffix=" Ha" label="Lahan Dikelola" /></div>
            <div className="bg-white"><StatItem target={karyawanCount} suffix="+" label="Karyawan & Mitra" /></div>
            <div className="bg-white"><StatItem target={9} suffix="+" label="Komoditas Unggul" /></div>
          </div>
        </div>
      </section>

      {/* ===== COMPANY PROFILE (click-to-load video) ===== */}
      <section id="profil" className="scroll-mt-16 bg-green-800">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <div className="text-xs font-semibold tracking-[0.16em] text-green-100">COMPANY PROFILE</div>
            <h2 className="mt-3 text-xl sm:text-2xl md:text-3xl font-bold tracking-tight leading-tight text-white">
              Company Profile PT Bumi Surya Farm 2026
            </h2>
            <p className="mt-4 text-sm leading-6 sm:leading-7 text-green-50">
              Sebagai pionir dalam industri agro terintegrasi di Indonesia, PT Bumi Surya Farm menyediakan solusi terintegrasi yang mencakup seluruh rantai pertanian, dari hulu hingga hilir, melalui pendekatan Agri-Management, Agri-Input, dan Agri-Output.
            </p>
          </div>
          <div className="mt-8 mx-auto max-w-3xl overflow-hidden rounded-2xl border border-green-900/40 shadow-lg bg-black aspect-video flex items-center justify-center">
            <iframe
              className="h-full w-full"
              src="https://www.youtube-nocookie.com/embed/v9RQKL-zRkM"
              title="Company Profile PT Bumi Surya Farm"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* ===== KATALOG BIBIT ===== */}
      <section id="produk" className="scroll-mt-16 bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="mx-auto max-w-lg text-center">
            <span className="inline-block rounded-md bg-green-700 px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] text-white">KATALOG BIBIT</span>
            <h2 className="mt-3 text-lg sm:text-2xl font-bold tracking-tight leading-tight text-slate-900">
              Bibit Unggul, Siap Tanam
            </h2>
            <p className="mt-2 text-sm text-slate-500">Bibit unggul berkualitas, siap tanam untuk lahan Anda.</p>
          </div>

          <div className="mt-8 sm:mt-10 mx-auto max-w-5xl grid gap-6 sm:gap-8 lg:gap-10 grid-cols-2 lg:grid-cols-3">
            {bibit.map((b) => {
              const habis = b.status === "Habis";
              return (
                <article key={b.id} className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-shadow hover:shadow-md">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50">
                    <Image src={fotoBibit(b)} alt={b.nama} fill sizes="(max-width:640px) 50vw, 33vw" className="object-contain group-hover:scale-105 transition-transform duration-300" />
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <h3 className="text-sm font-semibold leading-snug text-slate-900 line-clamp-2">{b.nama}</h3>
                    <div className="mt-auto flex flex-col gap-3">
                      <span
                        className={`inline-flex w-fit items-center rounded-md px-2 py-1 text-[10px] font-bold tracking-wide text-white ${
                          habis ? "bg-slate-500" : b.status === "Stok Menipis" ? "bg-amber-600" : "bg-green-700"
                        }`}
                      >
                        {b.status.toUpperCase()}
                      </span>
                      <div className="text-lg font-bold text-slate-900">
                        Rp {formatRupiah(b.harga)}
                        <span className="text-xs font-normal text-slate-500">/{b.satuan}</span>
                      </div>
                      {habis ? (
                        <span className="block rounded-full bg-slate-100 py-2 text-center text-xs font-semibold text-slate-500">Stok Habis</span>
                      ) : (
                        <a href={waPesanBibit(b.nama, b.id)} target="_blank" rel="noopener noreferrer" className="block">
                          <span className="flex items-center justify-center gap-1.5 rounded-full bg-green-700 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-800">
                            <MessageCircle className="h-3.5 w-3.5" /> Pesan via WhatsApp
                          </span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-8 sm:mt-10 text-center">
            <Link href="/bibit">
              <Button className="rounded-full bg-green-700 hover:bg-green-800 text-white px-8 py-3">
                Lihat Semua Bibit
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}