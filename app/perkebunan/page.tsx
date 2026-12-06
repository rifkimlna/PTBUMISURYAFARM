export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScanLine } from "lucide-react";
import { PohonTable } from "@/components/admin/pohon-table";
import { StatusDonut } from "@/components/admin/status-donut";
import { BarHasilBlok } from "@/components/admin/bar-hasil-blok";
import { PanenChart } from "@/components/admin/panen-chart";
import { DbErrorBanner } from "@/components/admin/db-error-banner";
import Link from "next/link";

type PohonDashboardRow = {
  id: string;
  namaPohon: string | null;
  varietas: string;
  lokasiBlok: string;
  tanggalTanam: Date;
  koordinat: string | null;
  hasilPanen: unknown;
  pemupukan: string | null;
  pengobatan: string | null;
  tinggiM: unknown;
  lingkarBatangCm: unknown;
  phTanah: unknown;
  diukurPada: Date | null;
  status: string;
  fotoGeotagUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  geotagSource: string | null;
  geotagTimestamp: Date | null;
  _count: { riwayat: number };
};

export default async function PertanianDashboard() {
  const tujuhHari = new Date();
  tujuhHari.setDate(tujuhHari.getDate() + 7);
  // DB bisa tidak terjangkau (mis. DATABASE_URL belum diisi di Vercel).
  // Jangan lempar — tampilkan dashboard kosong + peringatan, bukan 500.
  let total = 0;
  let sehat = 0;
  let perhatian = 0;
  let sakit = 0;
  let tanpaGeotag = 0;
  let pohon: PohonDashboardRow[] = [];
  let panenTotal: { _sum: { jumlahKg: unknown }; _count: { _all: number } } = { _sum: { jumlahKg: 0 }, _count: { _all: 0 } };
  let pohonPanen: { pohonId: string }[] = [];
  let jadwalMendesak = 0;
  let antrean: { id: string; lokasiBlok: string; status: string; varietas: string }[] = [];
  let dbError: string | null = null;
  try {
    [total, sehat, perhatian, sakit, tanpaGeotag, pohon, panenTotal, pohonPanen, jadwalMendesak, antrean] = await Promise.all([
      prisma.pohon.count(),
      prisma.pohon.count({ where: { status: "SEHAT" } }),
      prisma.pohon.count({ where: { status: "PERLU_PERHATIAN" } }),
      prisma.pohon.count({ where: { status: "SAKIT" } }),
      prisma.pohon.count({ where: { fotoGeotagUrl: null } }),
      prisma.pohon.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { _count: { select: { riwayat: true } } } }),
      // Sumber tunggal: tabel Panen. Pohon.hasilPanen hanya snapshot, tidak dipakai agregat.
      prisma.panen.aggregate({ _sum: { jumlahKg: true }, _count: { _all: true } }),
      prisma.panen.groupBy({ by: ["pohonId"] }),
      prisma.jadwalPerawatan.count({ where: { status: "RENCANA", tanggalRencana: { lte: tujuhHari } } }),
      prisma.pohon.findMany({
        where: { status: { in: ["SAKIT", "PERLU_PERHATIAN"] } },
        orderBy: { updatedAt: "desc" },
        take: 10,
        select: { id: true, lokasiBlok: true, status: true, varietas: true },
      }),
    ]);
  } catch (e) {
    console.error("[perkebunan] database tidak terjangkau:", e instanceof Error ? e.message : e);
    dbError = "Database tidak terhubung. Cek DATABASE_URL di Vercel (Project Settings → Environment Variables) lalu redeploy.";
  }
  const sudahPanen = pohonPanen.length;
  const displayKg = Number(panenTotal._sum.jumlahKg ?? 0);
  const rataKg = total ? displayKg / total : 0;

  return (
    <div className="space-y-6 sm:space-y-8 min-w-0">
      <div className="flex flex-row items-center justify-between gap-2 sm:gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-base sm:text-2xl font-semibold tracking-tight text-slate-900 truncate">
            Perkebunan
          </h1>
          <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-sm text-slate-400">Ringkasan kebun</p>
        </div>
        <Link href="/perkebunan/scan" className="shrink-0 ml-auto">
          <Button size="sm" className="rounded-full bg-green-700 hover:bg-green-800 h-9 px-3.5 text-xs sm:h-10 sm:px-5 sm:text-sm cursor-pointer shadow-sm">
            <ScanLine className="h-3.5 w-3.5" /> Scan
          </Button>
        </Link>
      </div>

      {dbError && <DbErrorBanner />}

      {tanpaGeotag > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-sm font-medium text-amber-800">⚠️ {tanpaGeotag} pohon belum ada foto</div>
          <Link href="/perkebunan/pohon?hasGeotag=false" className="text-xs font-medium text-amber-800 underline shrink-0">Lihat →</Link>
        </div>
      )}

      {jadwalMendesak > 0 && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-sm font-medium text-green-800">{jadwalMendesak} jadwal perawatan mendesak (terlewat / ≤7 hari)</div>
          <Link href="/perkebunan/jadwal" className="text-xs font-medium text-green-800 underline shrink-0">Lihat →</Link>
        </div>
      )}

      {antrean.length > 0 && (
        <Card className="border-red-100">
          <div className="flex items-center justify-between border-b border-slate-50 px-4 sm:px-6 py-4 gap-2">
            <div className="text-sm font-medium tracking-tight text-slate-900">Perlu tindakan</div>
            <Link href="/perkebunan/pohon" className="text-xs font-medium text-red-700 hover:underline shrink-0">{antrean.length} pohon →</Link>
          </div>
          <div className="divide-y divide-slate-50">
            {antrean.map((p) => (
              <Link key={p.id} href={`/perkebunan/pohon/${p.id}/edit`} className="flex items-center gap-3 px-4 sm:px-6 py-2.5 hover:bg-slate-50">
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${p.status === "SAKIT" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                  {p.status === "SAKIT" ? "Sakit" : "Perhatian"}
                </span>
                <span className="font-mono text-xs text-slate-900 truncate">{p.id}</span>
                <span className="ml-auto text-xs text-slate-400 shrink-0">{p.lokasiBlok}</span>
              </Link>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total", value: total, hint: "pohon", accent: "" },
          { label: "Sehat", value: sehat, hint: "pohon", accent: "text-green-800" },
          { label: "Perhatian", value: perhatian, hint: "pohon", accent: "text-amber-600" },
          { label: "Sakit", value: sakit, hint: "pohon", accent: "text-red-500" },
        ].map((s) => (
          <Card key={s.label} className="border-slate-100">
            <CardContent className="p-5">
              <div className="text-xs tracking-wide text-slate-400">{s.label}</div>
              <div className={`mt-2 text-3xl font-semibold tracking-tight ${s.accent || "text-slate-900"}`}>{s.value}</div>
              <div className="mt-1 text-xs text-slate-400">{s.hint}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Summary Panen - minimalis, terbaca semua kalangan */}
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium tracking-tight text-slate-900">Panen</div>
        <Link href="/perkebunan/panen" className="text-xs font-medium text-green-800 hover:underline shrink-0">Kelola →</Link>
      </div>
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
        <Card className="border-slate-100"><CardContent className="p-5"><div className="text-xs tracking-wide text-slate-400">Total Panen</div><div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{displayKg.toLocaleString("id-ID", { maximumFractionDigits: 1 })} KG</div><div className="mt-1 text-xs text-slate-400">{`${panenTotal._count._all} panen tercatat`}</div></CardContent></Card>
        <Card className="border-slate-100"><CardContent className="p-5"><div className="text-xs tracking-wide text-slate-400">Rata-rata</div><div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{rataKg.toLocaleString("id-ID", { maximumFractionDigits: 1 })} KG</div><div className="mt-1 text-xs text-slate-400">per pohon</div></CardContent></Card>
        <Card className="border-slate-100"><CardContent className="p-5"><div className="text-xs tracking-wide text-slate-400">Sudah Panen</div><div className="mt-2 text-2xl font-semibold tracking-tight text-green-700">{sudahPanen}/{total}</div><div className="mt-1 text-xs text-slate-400">{total ? Math.round((sudahPanen / total) * 100) : 0}% pohon</div></CardContent></Card>
      </div>

      {/* Chart Grid - auto layout HP 1 kolom, tablet 2, desktop 2+1 */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        <StatusDonut />
        <BarHasilBlok groupBy="blok" />
      </div>
      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        <BarHasilBlok groupBy="varietas" />
        <PanenChart />
      </div>

      <Card className="overflow-hidden border-slate-100">
        <div className="flex items-center justify-between border-b border-slate-50 px-4 sm:px-6 py-4 gap-2">
          <div className="text-sm font-medium tracking-tight text-slate-900">Data Pohon</div>
          <div className="text-xs text-slate-400 shrink-0">{pohon.length} entri</div>
        </div>
        <PohonTable
          data={pohon.map((p) => ({
            id: p.id,
            namaPohon: p.namaPohon,
            varietas: p.varietas,
            lokasiBlok: p.lokasiBlok,
            tanggalTanam: p.tanggalTanam.toISOString(),
            koordinat: p.koordinat,
            hasilPanen: p.hasilPanen == null ? null : String(p.hasilPanen),
            pemupukan: p.pemupukan,
            pengobatan: p.pengobatan,
            tinggiM: p.tinggiM == null ? null : Number(p.tinggiM),
            lingkarBatangCm: p.lingkarBatangCm == null ? null : String(p.lingkarBatangCm),
            phTanah: p.phTanah == null ? null : String(p.phTanah),
            diukurPada: p.diukurPada?.toISOString() ?? null,
            status: p.status,
            fotoGeotagUrl: p.fotoGeotagUrl,
            latitude: p.latitude,
            longitude: p.longitude,
            geotagSource: p.geotagSource,
            geotagTimestamp: p.geotagTimestamp?.toISOString() ?? null,
            _count: p._count,
          }))}
        />
      </Card>
    </div>
  );
}
