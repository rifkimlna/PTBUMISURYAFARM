export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, Leaf, MapPinned, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { isRealFotoUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { klasifikasiUkuran, labelKategori } from "@/lib/klasifikasi-pohon";
import { COMPANY, waLink } from "@/lib/company";

type Params = { params: Promise<{ id: string }> };

const STATUS_LABEL: Record<string, string> = {
  SEHAT: "Sehat",
  PERLU_PERHATIAN: "Perlu perhatian",
  SAKIT: "Sakit",
  MATI: "Mati",
};

const getPohon = cache(async (id: string) => {
  return prisma.pohon.findUnique({
    where: { id },
    select: {
      id: true,
      namaPohon: true,
      varietas: true,
      lokasiBlok: true,
      tanggalTanam: true,
      tinggiM: true,
      status: true,
      fotoGeotagUrl: true,
      latitude: true,
      longitude: true,
    },
  });
});

function statusBadge(s: string) {
  switch (s) {
    case "SEHAT":
      return <Badge variant="sehat">Sehat</Badge>;
    case "PERLU_PERHATIAN":
      return <Badge variant="perhatian">Perlu perhatian</Badge>;
    case "SAKIT":
      return <Badge variant="sakit">Sakit</Badge>;
    case "MATI":
      return <Badge variant="mati">Mati</Badge>;
    default:
      return <Badge variant="outline">{s}</Badge>;
  }
}

function hitungUsiaTahun(tanggalTanam: Date) {
  const usiaHari = Math.floor((Date.now() - new Date(tanggalTanam).getTime()) / (1000 * 60 * 60 * 24));
  return (Math.max(usiaHari, 0) / 365).toFixed(1);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const p = await getPohon(id);
  if (!p) return { title: "Pohon tidak ditemukan" };
  const nama = p.namaPohon || p.varietas;
  return {
    title: `${nama} (${p.id}) — Data Pohon`,
    description: `Data pohon ${p.id}: varietas ${p.varietas}, blok ${p.lokasiBlok}, status ${
      STATUS_LABEL[p.status] ?? p.status
    }. Diverifikasi melalui QR PT Bumi Surya Farm.`,
  };
}

export default async function PublicPohonPage({ params }: Params) {
  const { id } = await params;
  const p = await getPohon(id);
  if (!p) notFound();

  const usiaTahunVal = hitungUsiaTahun(p.tanggalTanam);
  const hasFoto = isRealFotoUrl(p.fotoGeotagUrl);
  const kategori = klasifikasiUkuran(p.tinggiM == null ? null : Number(p.tinggiM));
  const mapsUrl =
    p.latitude != null && p.longitude != null
      ? `https://maps.google.com/?q=${p.latitude},${p.longitude}`
      : null;

  const stats = [
    { label: "Varietas", value: p.varietas },
    { label: "Blok", value: p.lokasiBlok },
    { label: "Usia", value: `${usiaTahunVal} tahun` },
    { label: "Tinggi", value: p.tinggiM != null ? `${Number(p.tinggiM).toFixed(2)} m` : "Belum ukur" },
  ];

  return (
    <div className="min-h-screen bg-[#FDFCF8]">
      <div className="mx-auto max-w-md px-4 py-6 sm:py-10">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 py-1.5 text-sm font-medium text-slate-700 underline-offset-4 transition-colors hover:text-green-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Beranda
          </Link>
          {statusBadge(p.status)}
        </div>

        {/* Kartu identitas pohon */}
        <article className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-green-800 px-5 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Leaf aria-hidden="true" className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium tracking-widest text-green-100">
                  {COMPANY.name.toUpperCase()}
                </div>
                <h1 className="font-mono text-lg font-bold tracking-tight">{p.id}</h1>
                <p className="truncate text-sm text-green-50">
                  {p.namaPohon || p.varietas} • {p.lokasiBlok}
                </p>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 divide-x divide-y divide-slate-200 border-t border-slate-200">
            {stats.map((s) => (
              <div key={s.label} className="px-4 py-3.5">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">{s.label}</dt>
                <dd className="mt-0.5 text-sm font-semibold leading-snug text-slate-900">{s.value}</dd>
              </div>
            ))}
          </dl>

          <div className="border-t border-slate-200 px-4 py-3.5">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-600">Klasifikasi ukuran</div>
            <div className="mt-0.5 text-sm font-semibold text-slate-900">{labelKategori(kategori)}</div>
          </div>
        </article>

        {/* Foto */}
        {hasFoto ? (
          <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element -- URL foto lapangan dapat berasal dari penyimpanan eksternal */}
            <img
              src={p.fotoGeotagUrl!}
              alt={`Foto lapangan pohon ${p.id} (${p.varietas})`}
              loading="lazy"
              decoding="async"
              className="block h-auto w-full"
            />
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center justify-center gap-1.5 border-t border-slate-200 py-2.5 text-sm font-medium text-green-800 transition-colors hover:bg-green-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-700"
              >
                <MapPinned aria-hidden="true" className="h-4 w-4" /> Lihat lokasi di Google Maps
              </a>
            )}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center">
            <Leaf aria-hidden="true" className="h-6 w-6 text-slate-500" />
            <p className="text-sm text-slate-600">Belum ada foto lapangan untuk pohon ini.</p>
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-green-800 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
              >
                <MapPinned aria-hidden="true" className="h-4 w-4" /> Lihat lokasi di Google Maps
              </a>
            )}
          </div>
        )}

        {/* Aksi */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <Button asChild className="h-11 flex-1 rounded-full">
            <a
              href={waLink(
                `Halo ${COMPANY.name}, saya melihat data pohon ${p.id} (${p.varietas}, blok ${p.lokasiBlok}) dan ingin bertanya.`
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle aria-hidden="true" className="h-4 w-4" /> Hubungi via WhatsApp
            </a>
          </Button>
          <Button asChild variant="outline" className="h-11 flex-1 rounded-full">
            <Link href="/scan">Scan Pohon Lain</Link>
          </Button>
        </div>

        <p className="mt-4 text-center text-xs leading-5 text-slate-600">
          Data ditampilkan dari sistem pencatatan {COMPANY.shortName}.
        </p>
      </div>
    </div>
  );
}
