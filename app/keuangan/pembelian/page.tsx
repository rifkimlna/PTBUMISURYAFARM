export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { PembelianContent } from "@/components/admin/pembelian-content";

// Halaman Pembelian PT BST.
// Tab Faktur memakai data nyata (FakturPembelian + Tagihan HUTANG);
// tab Pengiriman/Pesanan/Penawaran/Permintaan memakai DokumenPembelian +
// PengirimanPembelian nyata. Alur: Permintaan -> Penawaran -> Pesanan (PO) ->
// Pengiriman (penerimaan) -> Faktur -> Utang -> Pembayaran -> Kas & Bank -> COA.
const TAB_VALID = ["faktur", "tukar-faktur", "pengiriman", "pesanan", "penawaran", "permintaan"] as const;

type FakturDbRow = {
  id: string;
  noFaktur: string;
  tanggal: Date;
  jatuhTempo: Date | null;
  total: unknown;
  supplier: { nama: string };
  tagihan: { id: string; status: string; sisa: unknown } | null;
  pesan: string | null;
  memo: string | null;
  _count: { lampiran: number };
};

type DokumenDbRow = {
  id: string;
  tipe: "PERMINTAAN" | "PENAWARAN" | "PESANAN" | "TUKAR_FAKTUR";
  noDokumen: string;
  status: string;
  departemen: string | null;
  tanggal: Date;
  jatuhTempo: Date | null;
  total: unknown;
  supplier: { nama: string } | null;
  referensi: { refId: string }[];
  pesan: string | null;
  memo: string | null;
  _count: { pengiriman: number; lampiran: number };
};

type KirimDbRow = {
  id: string;
  noPengiriman: string;
  tanggalPengiriman: Date | null;
  createdAt: Date;
  supplier: { nama: string };
  pesanan: { id: string; noDokumen: string };
  pesan: string | null;
  memo: string | null;
  _count: { items: number; lampiran: number };
};

type ReferensiDbRow = { tipe: string; referensi: { refId: string }[] };

export default async function PembelianPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const initialTab = (TAB_VALID as readonly string[]).includes(sp?.tab ?? "")
    ? (sp?.tab as (typeof TAB_VALID)[number])
    : "faktur";

  const now = new Date();
  const awalHariIni = new Date(now);
  awalHariIni.setHours(0, 0, 0, 0);
  const awal30Hari = new Date(now);
  awal30Hari.setDate(awal30Hari.getDate() - 30);
  awal30Hari.setHours(0, 0, 0, 0);

  let dbError = false;
  let rows: FakturDbRow[] = [];
  let docs: DokumenDbRow[] = [];
  let kirim: KirimDbRow[] = [];
  let semuaReferensi: ReferensiDbRow[] = [];

  try {
    [rows, docs, kirim, semuaReferensi] = await Promise.all([
      prisma.fakturPembelian.findMany({
        orderBy: { tanggal: "desc" },
        take: 100,
        include: {
          supplier: { select: { nama: true } },
          tagihan: { select: { id: true, status: true, sisa: true } },
          _count: { select: { lampiran: true } },
        },
      }),
      prisma.dokumenPembelian.findMany({
        where: { tipe: { in: ["PESANAN", "PENAWARAN", "PERMINTAAN", "TUKAR_FAKTUR"] } },
        orderBy: { tanggal: "desc" },
        take: 100,
        include: {
          supplier: { select: { nama: true } },
          referensi: { select: { refId: true } },
          _count: { select: { pengiriman: true, lampiran: true } },
        },
      }),
      prisma.pengirimanPembelian.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          supplier: { select: { nama: true } },
          pesanan: { select: { id: true, noDokumen: true } },
          _count: { select: { items: true, lampiran: true } },
        },
      }),
      prisma.dokumenPembelian.findMany({
        take: 500,
        orderBy: { tanggal: "desc" },
        select: { tipe: true, referensi: { select: { refId: true } } },
      }),
    ]);
  } catch (e) {
    console.error("[keuangan/pembelian] database tidak terjangkau:", e instanceof Error ? e.message : e);
    dbError = true;
  }

  // Total Tukar Faktur = jumlah sisa utang yang dirujuk. Dokumen lama bisa
  // tersimpan dengan total 0, jadi dihitung ulang saat tampil sebagai cadangan.
  const tukarReferensiIds = docs
    .filter((d) => d.tipe === "TUKAR_FAKTUR")
    .flatMap((d) => d.referensi.map((r: { refId: string }) => r.refId));
  const tukarTagihan =
    tukarReferensiIds.length > 0
      ? (() => {
          try {
            return prisma.tagihan.findMany({
              where: { id: { in: tukarReferensiIds } },
              select: { id: true, sisa: true },
            });
          } catch {
            return Promise.resolve([]);
          }
        })()
      : [];
  const sisaRujukanMap = new Map((await tukarTagihan).map((t) => [t.id, Number(t.sisa)]));

  // Himpunan id yang sudah dirujuk dokumen turunan / faktur.
  const dirujukDokumen = new Set<string>();
  for (const r of semuaReferensi) {
    for (const ref of r.referensi) dirujukDokumen.add(ref.refId);
  }
  const fakturMerujuk = await prisma.fakturPembelian.findMany({
    take: 500,
    orderBy: { tanggal: "desc" },
    select: { referensi: { select: { refId: true } } },
  });
  const dirujukFaktur = new Set<string>();
  for (const f of fakturMerujuk) {
    for (const ref of f.referensi) dirujukFaktur.add(ref.refId);
  }

  // Ringkasan WAJIB dari sumber yang sama dengan tabel (FakturPembelian +
  // utang tertautnya), bukan seluruh Tagihan HUTANG — agar angka card
  // konsisten dengan isi tabel. Tanpa faktur: semua Rp0.
  const tagihanIds = rows.map((f) => f.tagihan?.id).filter((v): v is string => Boolean(v));
  const pelunasan30 =
    tagihanIds.length > 0
      ? await prisma.transaksiKas.aggregate({
          where: {
            tipe: "PENGELUARAN",
            tagihanId: { in: tagihanIds },
            tanggal: { gte: awal30Hari },
          },
          _sum: { jumlah: true },
          _count: { id: true },
        })
      : { _sum: { jumlah: null }, _count: { id: 0 } };

  let belumDibayar = 0;
  let belumDibayarCount = 0;
  let telatDibayar = 0;
  let telatDibayarCount = 0;
  for (const f of rows) {
    const st = f.tagihan?.status ?? "BELUM_LUNAS";
    if (st === "LUNAS") continue;
    const sisa = f.tagihan ? Number(f.tagihan.sisa) : Number(f.total);
    belumDibayar += sisa;
    belumDibayarCount += 1;
    if (f.jatuhTempo && new Date(f.jatuhTempo) < awalHariIni) {
      telatDibayar += sisa;
      telatDibayarCount += 1;
    }
  }

  return (
    <div className="space-y-6">
      {dbError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <div className="text-sm font-medium text-red-800">⚠️ Database tidak terhubung — data pembelian mungkin kosong.</div>
          <div className="mt-1 text-xs text-red-600">Cek DATABASE_URL di Vercel Environment Variables lalu redeploy.</div>
        </div>
      )}
      <PembelianContent
        initialTab={initialTab}
        summary={{
          belumDibayar,
          belumDibayarCount,
          telatDibayar,
          telatDibayarCount,
          pelunasan30Hari: Number(pelunasan30._sum.jumlah ?? 0),
          pelunasan30Count: pelunasan30._count.id,
        }}
        faktur={rows.map((f) => {
          const st = (f.tagihan?.status ?? "BELUM_LUNAS") as "BELUM_LUNAS" | "LUNAS_SEBAGIAN" | "LUNAS";
          return {
            id: f.id,
            noFaktur: f.noFaktur,
            supplier: f.supplier.nama,
            tanggal: f.tanggal.toISOString(),
            jatuhTempo: f.jatuhTempo?.toISOString() ?? null,
            status: st,
            telat:
              st !== "LUNAS" && f.jatuhTempo ? new Date(f.jatuhTempo) < awalHariIni : false,
            sisa: f.tagihan ? Number(f.tagihan.sisa) : Number(f.total),
            total: Number(f.total),
            tagihanId: f.tagihan?.id ?? null,
            pesan: f.pesan,
            memo: f.memo,
            lampiranCount: f._count.lampiran,
          };
        })}
        docs={docs.map((d) => {
          let status = d.status === "DITUTUP" ? "SELESAI" : d.status;
          // Dokumen yang sudah ada turunan / faktur / pengiriman bukan lagi Belum Ditagih.
          if (status === "BELUM_DITAGIH") {
            if (d.tipe === "PESANAN" && ((d._count?.pengiriman ?? 0) > 0 || dirujukFaktur.has(d.id))) status = "SELESAI";
            else if (dirujukDokumen.has(d.id) || dirujukFaktur.has(d.id)) status = "SELESAI";
          }
          return {
            id: d.id,
            tipe: d.tipe,
            noDokumen: d.noDokumen,
            pihak: d.supplier?.nama ?? d.departemen ?? "-",
            tanggal: d.tanggal.toISOString(),
            jatuhTempo: d.jatuhTempo?.toISOString() ?? null,
            status,
            total:
              d.tipe === "TUKAR_FAKTUR"
                ? d.referensi.reduce((s: number, r: { refId: string }) => s + (sisaRujukanMap.get(r.refId) ?? 0), 0)
                : Number(d.total),
            pesan: d.pesan,
            memo: d.memo,
            lampiranCount: d._count.lampiran,
          };
        })}
        kirim={kirim.map((p) => ({
          id: p.id,
          noPengiriman: p.noPengiriman,
          pesananId: p.pesanan.id,
          pesananNo: p.pesanan.noDokumen,
          supplier: p.supplier.nama,
          tanggal: (p.tanggalPengiriman ?? p.createdAt).toISOString(),
          jumlahItem: p._count.items,
          // Penerimaan baru = Belum Ditagih; Selesai setelah pesanan asalnya difaktur.
          status: dirujukFaktur.has(p.pesanan.id) ? "SELESAI" : "BELUM_DITAGIH",
          pesan: p.pesan,
          memo: p.memo,
          lampiranCount: p._count.lampiran,
        }))}
      />
    </div>
  );
}
