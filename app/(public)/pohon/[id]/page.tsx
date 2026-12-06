export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { isRealFotoUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { klasifikasiUkuran, labelKategori } from "@/lib/klasifikasi-pohon";
import { Leaf, MapPinned, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

function statusBadge(s: string) {
  switch (s) {
    case "SEHAT":
      return <Badge variant="sehat">Sehat</Badge>;
    case "PERLU_PERHATIAN":
      return <Badge variant="perhatian">Perhatian</Badge>;
    case "SAKIT":
      return <Badge variant="sakit">Sakit</Badge>;
    case "MATI":
      return <Badge variant="mati">Mati</Badge>;
    default:
      return <Badge variant="outline">{s}</Badge>;
  }
}

export default async function PublicPohonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pohon = await prisma.pohon.findUnique({
    where: { id },
    select: {
      id: true, namaPohon: true, varietas: true, lokasiBlok: true, tanggalTanam: true,
      tinggiM: true, status: true, fotoGeotagUrl: true, latitude: true, longitude: true,
    },
  });
  if (!pohon) notFound();
  const p = pohon as unknown as {
    id: string; namaPohon: string | null; varietas: string; lokasiBlok: string; tanggalTanam: Date;
    tinggiM: number | null; status: string;
    fotoGeotagUrl: string | null; latitude: number | null; longitude: number | null;
  };

  const getUsiaTahun = () => {
    const d = new Date(p.tanggalTanam);
    const usiaHari = Math.floor((new Date().getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    return (usiaHari / 365).toFixed(1);
  };
  const usiaTahunVal = getUsiaTahun();
  const hasFoto = isRealFotoUrl(p.fotoGeotagUrl);
  const kategori = klasifikasiUkuran(p.tinggiM);
  const mapsUrl = p.latitude != null && p.longitude != null
    ? `https://maps.google.com/?q=${p.latitude},${p.longitude}`
    : null;

  const stats = [
    { label: "Varietas", value: p.varietas },
    { label: "Blok", value: p.lokasiBlok },
    { label: "Usia", value: `${usiaTahunVal} thn` },
    { label: "Tinggi", value: p.tinggiM != null ? `${Number(p.tinggiM).toFixed(2)} m` : "Belum ukur" },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-sm px-4 py-5 sm:max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" /> Beranda
          </Link>
          {statusBadge(p.status as string)}
        </div>

        {/* Hero card */}
        <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
          <div className="bg-green-700 px-5 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <Leaf className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-medium tracking-widest text-green-100">PT BUMI SURYA FARM</div>
                <div className="font-mono text-lg font-bold tracking-tight">{p.id}</div>
                <div className="truncate text-xs text-green-100">
                  {p.namaPohon || p.varietas} • {p.lokasiBlok}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100">
            {stats.map((s) => (
              <div key={s.label} className="px-4 py-3">
                <div className="text-[10px] font-medium tracking-wide text-slate-400">{s.label.toUpperCase()}</div>
                <div className="mt-0.5 text-sm font-semibold text-slate-900 leading-snug">{s.value}</div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 px-4 py-3">
            <div className="text-[10px] font-medium tracking-wide text-slate-400">KLASIFIKASI UKURAN</div>
            <div className="mt-0.5 text-sm font-semibold text-slate-900">{labelKategori(kategori)}</div>
          </div>
        </div>

        {/* Photo */}
        {hasFoto ? (
          <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
            <img src={p.fotoGeotagUrl!} alt={`Foto ${p.id}`} className="w-full h-auto block" />
            {mapsUrl && (
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 border-t border-slate-100 py-2.5 text-xs font-medium text-green-700 hover:bg-green-50">
                <MapPinned className="h-3.5 w-3.5" /> Lihat lokasi di Maps
              </a>
            )}
          </div>
        ) : (
          <div className="mt-4 flex h-20 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white text-sm text-slate-400">
            Belum ada foto
          </div>
        )}

        {/* Actions */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link href="/" className="block">
            <Button variant="outline" className="w-full rounded-full h-11 text-sm">Kembali</Button>
          </Link>
          <a href={`https://wa.me/628123456789?text=Halo%20PT%20BUMI%20SURYA%20FARM%20(${p.id})`} target="_blank" rel="noopener noreferrer" className="block">
            <Button className="w-full rounded-full h-11 text-sm bg-green-700 hover:bg-green-800">Hubungi</Button>
          </a>
        </div>
      </div>
    </div>
  );
}