export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { hitungStokSaatIni, tentukanStatusStok } from "@/lib/persediaan";
import { formatRupiah } from "@/lib/utils";
import { fotoBibit, waPesanBibit, type KatalogBibit } from "@/lib/katalog-bibit";
import { ArrowLeft, MessageCircle, Sprout } from "lucide-react";

type Params = { params: Promise<{ id: string }> };

const getBibit = cache(async (id: string) => {
  return prisma.persediaanBarang
    .findUnique({ where: { id: id.toUpperCase() } })
    .catch(() => null);
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const b = await getBibit(id);
  if (!b || b.kategori !== "Bibit/Benih") {
    return { title: "Bibit tidak ditemukan" };
  }
  return {
    title: `${b.namaBarang} — Katalog Bibit`,
    description:
      b.keterangan?.trim() ||
      `Bibit ${b.namaBarang} dari PT Bumi Surya Farm. Cek harga dan ketersediaan stok, pesan via WhatsApp.`,
  };
}

export default async function BibitDetailPage({ params }: Params) {
  const { id } = await params;
  const b = await getBibit(id);
  if (!b || b.kategori !== "Bibit/Benih") notFound();

  const agg = await prisma.riwayatStok
    .groupBy({ by: ["jenis"], where: { barangId: b.id }, _sum: { jumlah: true } })
    .catch(() => []);
  const masuk = agg.find((a) => a.jenis === "MASUK")?._sum.jumlah ?? 0;
  const keluar = agg.find((a) => a.jenis === "KELUAR")?._sum.jumlah ?? 0;
  const stok = hitungStokSaatIni(b.stokAwal, [
    { jenis: "MASUK", jumlah: masuk },
    { jenis: "KELUAR", jumlah: keluar },
  ]);
  const item: KatalogBibit = {
    id: b.id,
    nama: b.namaBarang,
    harga: b.hargaJual == null ? Number(b.hargaSatuan) : Number(b.hargaJual),
    satuan: b.satuan,
    stok,
    fotoUrl: b.fotoUrl,
    keterangan: b.keterangan,
    status: tentukanStatusStok(stok),
  };

  const lain = await prisma.persediaanBarang
    .findMany({ where: { kategori: "Bibit/Benih", id: { not: b.id } }, take: 3, orderBy: { createdAt: "desc" } })
    .catch(() => []);

  const habis = item.status === "Habis";

  return (
    <div className="min-h-screen bg-[#FDFCF8]">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          href="/bibit"
          className="inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-sm font-medium text-slate-600 underline-offset-4 transition-colors hover:text-green-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Kembali ke katalog
        </Link>

        <article className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid gap-0 md:grid-cols-2">
            <div className="relative aspect-square bg-slate-50 md:aspect-auto md:min-h-[420px]">
              <Image
                src={fotoBibit(item)}
                alt={item.nama}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-contain"
              />
            </div>
            <div className="flex flex-col p-5 sm:p-7">
              <div className="font-mono text-xs text-slate-500">{item.id}</div>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{item.nama}</h1>
              <div className="mt-3 text-2xl font-bold tabular-nums text-green-800">
                Rp {formatRupiah(item.harga)}{" "}
                <span className="text-sm font-normal text-slate-600">/{item.satuan}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    habis
                      ? "bg-slate-100 text-slate-700"
                      : item.status === "Stok Menipis"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-green-100 text-green-900"
                  }`}
                >
                  {item.status}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <Sprout aria-hidden="true" className="h-3.5 w-3.5 text-green-700" /> Stok: {item.stok} {item.satuan}
                </span>
              </div>
              {item.keterangan && (
                <p className="mt-4 text-sm leading-6 text-slate-700">{item.keterangan}</p>
              )}

              <div className="mt-auto flex flex-col gap-2 pt-6">
                {habis ? (
                  <Button disabled className="h-11 w-full rounded-full">
                    Stok Habis
                  </Button>
                ) : (
                  <Button
                    asChild
                    className="h-11 w-full rounded-full bg-green-700 hover:bg-green-800"
                  >
                    <a
                      href={waPesanBibit(item.nama, item.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle aria-hidden="true" className="h-4 w-4" /> Pesan via WhatsApp
                    </a>
                  </Button>
                )}
                <Button asChild variant="outline" className="h-11 w-full rounded-full">
                  <Link href="/bibit">Lihat Bibit Lain</Link>
                </Button>
              </div>
            </div>
          </div>
        </article>

        {lain.length > 0 && (
          <section className="mt-8" aria-labelledby="bibit-lain-heading">
            <h2 id="bibit-lain-heading" className="mb-3 text-base font-semibold text-slate-900">
              Bibit lainnya
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {lain.map((x) => (
                <Link
                  key={x.id}
                  href={`/bibit/${encodeURIComponent(x.id)}`}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
                >
                  <div className="relative aspect-square overflow-hidden bg-slate-50">
                    <Image
                      src={fotoBibit({ nama: x.namaBarang, fotoUrl: x.fotoUrl })}
                      alt={x.namaBarang}
                      fill
                      sizes="(max-width: 640px) 50vw, 33vw"
                      className="object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </div>
                  <div className="p-3 sm:p-4">
                    <div className="truncate text-sm font-medium text-slate-900">{x.namaBarang}</div>
                    <div className="mt-1 text-sm font-semibold tabular-nums text-green-800">
                      Rp {formatRupiah(x.hargaJual == null ? Number(x.hargaSatuan) : Number(x.hargaJual))}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
