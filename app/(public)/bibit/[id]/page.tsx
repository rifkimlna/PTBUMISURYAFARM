export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { hitungStokSaatIni, tentukanStatusStok } from "@/lib/persediaan";
import { formatRupiah } from "@/lib/utils";
import { fotoBibit, waPesanBibit, type KatalogBibit } from "@/lib/katalog-bibit";
import { ArrowLeft, MessageCircle, Sprout } from "lucide-react";

type Params = { params: Promise<{ id: string }> };

export default async function BibitDetailPage({ params }: Params) {
  const { id } = await params;
  const b = await prisma.persediaanBarang.findUnique({ where: { id: id.toUpperCase() } }).catch(() => null);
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
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6 sm:py-8">
        <Link href="/bibit" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Kembali ke katalog
        </Link>

        <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
          <div className="grid gap-0 md:grid-cols-2">
            <div className="bg-slate-50">
              <img src={fotoBibit(item)} alt={item.nama} className="aspect-square w-full object-contain" />
            </div>
            <div className="flex flex-col p-5 sm:p-6">
              <div className="font-mono text-xs text-slate-400">{item.id}</div>
              <h1 className="mt-1 text-lg sm:text-xl font-bold tracking-tight text-slate-900">{item.nama}</h1>
              <div className="mt-3 text-2xl font-bold text-green-700">
                Rp {formatRupiah(item.harga)} <span className="text-sm font-normal text-slate-500">/{item.satuan}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${habis ? "bg-slate-100 text-slate-500" : item.status === "Stok Menipis" ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                  {item.status}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Sprout className="h-3.5 w-3.5" /> Stok: {item.stok} {item.satuan}
                </span>
              </div>
              {item.keterangan && <p className="mt-4 text-sm leading-6 text-slate-600">{item.keterangan}</p>}

              <div className="mt-auto pt-5 flex flex-col gap-2">
                {habis ? (
                  <Button disabled className="rounded-full h-11 w-full">Stok Habis</Button>
                ) : (
                  <a href={waPesanBibit(item.nama, item.id)} target="_blank" rel="noopener noreferrer" className="w-full">
                    <Button className="rounded-full h-11 w-full bg-green-700 hover:bg-green-800 cursor-pointer">
                      <MessageCircle className="h-4 w-4" /> Pesan via WhatsApp
                    </Button>
                  </a>
                )}
                <Link href="/bibit" className="w-full">
                  <Button variant="outline" className="rounded-full h-11 w-full cursor-pointer">Lihat Bibit Lain</Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {lain.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Bibit lainnya</h2>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
              {lain.map((x) => (
                <Link key={x.id} href={`/bibit/${x.id}`} className="group overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-100 transition-shadow hover:shadow-md">
                  <div className="aspect-square bg-slate-50 overflow-hidden">
                    <img
                      src={x.fotoUrl || fotoBibit({ nama: x.namaBarang, fotoUrl: null })}
                      alt={x.namaBarang}
                      className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-3">
                    <div className="truncate text-sm font-medium text-slate-900">{x.namaBarang}</div>
                    <div className="mt-1 text-sm font-semibold text-green-700">
                      Rp {formatRupiah(x.hargaJual == null ? Number(x.hargaSatuan) : Number(x.hargaJual))}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}