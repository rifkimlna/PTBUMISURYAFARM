export const dynamic = 'force-dynamic';

import { prisma } from "@/lib/prisma";
import { PenjualanContent } from "@/components/admin/penjualan-content";

// Halaman utama modul Penjualan PT BST.
// Sumber data:
// - Tab Penagihan: Tagihan PIUTANG + DokumenPenjualan PROFORMA/TUKAR_FAKTUR
//   + PENAGIHAN yang belum punya piutang (agar terlihat dan bisa dihapus,
//   tidak menjadi dokumen yatim tak tersentuh).
// - Tab Pesanan/Penawaran: DokumenPenjualan per tipe.
// - Ringkasan pelunasan: TransaksiKas PEMASUKAN tertaut tagihan (tagihanId).
// Alur: Penawaran -> Pesanan -> Pengiriman -> Proforma/Tukar Faktur -> Penagihan
//   -> Piutang -> Pembayaran -> Kas & Bank -> COA.
const TAB_VALID = ["penagihan", "pengiriman", "pesanan", "penawaran"] as const;

type AggregateSisa = { _sum: { sisa: unknown }; _count: { id: number } };
type AggregateJumlah = { _sum: { jumlah: unknown }; _count: { id: number } };

type TagihanDbRow = {
  id: string;
  tanggal: Date;
  noInvoice: string | null;
  jenis: string | null;
  dokumen: string | null;
  pihak: string;
  keterangan: string | null;
  jatuhTempo: Date | null;
  status: string;
  sisa: unknown;
  jumlah: unknown;
  admin: { nama: string };
};

type DokumenJualDbRow = {
  id: string;
  tipe: string;
  noDokumen: string;
  status: string;
  tanggal: Date;
  jatuhTempo: Date | null;
  total: unknown;
  pelanggan: { nama: string };
  referensi: { refId: string }[];
  pesan: string | null;
  memo: string | null;
  _count: { pengiriman: number; lampiran: number };
};

type DokumenTagihanDbRow = { id: string; tipe: string; tagihanId: string | null };

type KirimJualDbRow = {
  id: string;
  noPengiriman: string;
  tanggalPengiriman: Date | null;
  createdAt: Date;
  pelanggan: { nama: string };
  pesanan: { id: string; noDokumen: string; status: string };
  pesan: string | null;
  memo: string | null;
  _count: { items: number; lampiran: number };
};

type ReferensiDbRow = { tipe: string; referensi: { refId: string }[] };

export default async function PenjualanPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const initialTab = TAB_VALID.includes(sp?.tab as (typeof TAB_VALID)[number])
    ? (sp?.tab as (typeof TAB_VALID)[number])
    : "penagihan";

  const now = new Date();
  const awalHariIni = new Date(now);
  awalHariIni.setHours(0, 0, 0, 0);
  const awal30Hari = new Date(now);
  awal30Hari.setDate(awal30Hari.getDate() - 30);
  awal30Hari.setHours(0, 0, 0, 0);

  let dbError = false;
  let belumDibayar: AggregateSisa = { _sum: { sisa: null }, _count: { id: 0 } };
  let telatDibayar: AggregateSisa = { _sum: { sisa: null }, _count: { id: 0 } };
  let pelunasan30: AggregateJumlah = { _sum: { jumlah: null }, _count: { id: 0 } };
  let rows: TagihanDbRow[] = [];
  let docs: DokumenJualDbRow[] = [];
  let docByTagihan: DokumenTagihanDbRow[] = [];
  let kirim: KirimJualDbRow[] = [];
  let semuaReferensi: ReferensiDbRow[] = [];

  try {
    [belumDibayar, telatDibayar, pelunasan30, rows, docs, docByTagihan, kirim, semuaReferensi] =
      await Promise.all([
        // Total sisa penagihan yang belum dibayar (termasuk lunas sebagian)
        prisma.tagihan.aggregate({
          where: { tipe: "PIUTANG", status: { not: "LUNAS" } },
          _sum: { sisa: true },
          _count: { id: true },
        }),
        // Penagihan yang lewat jatuh tempo dan belum lunas
        prisma.tagihan.aggregate({
          where: {
            tipe: "PIUTANG",
            status: { not: "LUNAS" },
            jatuhTempo: { lt: awalHariIni },
          },
          _sum: { sisa: true },
          _count: { id: true },
        }),
        // Pelunasan piutang yang diterima 30 hari terakhir (transaksi kas tertaut tagihan)
        prisma.transaksiKas.aggregate({
          where: {
            tipe: "PEMASUKAN",
            tagihanId: { not: null },
            tanggal: { gte: awal30Hari },
          },
          _sum: { jumlah: true },
          _count: { id: true },
        }),
        prisma.tagihan.findMany({
          where: { tipe: "PIUTANG" },
          orderBy: { tanggal: "desc" },
          take: 100,
          include: { admin: { select: { nama: true } } },
        }),
        // Dokumen non-penagihan untuk tab Penagihan (proforma/tukar) + tab Pesanan/Penawaran,
        // plus PENAGIHAN yang belum punya piutang agar terlihat dan bisa dikelola/dihapus.
        prisma.dokumenPenjualan.findMany({
          where: {
            OR: [
              { tipe: { in: ["PESANAN", "PENAWARAN", "PROFORMA", "TUKAR_FAKTUR"] } },
              { tipe: "PENAGIHAN", tagihanId: null },
            ],
          },
          orderBy: { tanggal: "desc" },
          take: 100,
          include: {
            pelanggan: { select: { nama: true } },
            referensi: { select: { refId: true } },
            _count: { select: { pengiriman: true, lampiran: true } },
          },
        }),
        // Peta tagihan -> dokumen (agar tombol edit membuka form dokumen yang sama)
        prisma.dokumenPenjualan.findMany({
          where: { tagihanId: { not: null } },
          select: { id: true, tipe: true, tagihanId: true },
        }),
        // Pengiriman nyata (tanpa transaksi keuangan) untuk tab Pengiriman
        prisma.pengirimanPenjualan.findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
          include: {
            pelanggan: { select: { nama: true } },
            pesanan: { select: { id: true, noDokumen: true, status: true } },
            _count: { select: { items: true, lampiran: true } },
          },
        }),
        // Rantai dokumen untuk status tampilan (pesanan terkirim/ditagih -> Selesai).
        prisma.dokumenPenjualan.findMany({
          take: 500,
          orderBy: { tanggal: "desc" },
          select: { tipe: true, referensi: { select: { refId: true } } },
        }),
      ]);
  } catch (e) {
    console.error("[keuangan/penjualan] database tidak terjangkau:", e instanceof Error ? e.message : e);
    dbError = true;
  }

  const docMap: Record<string, { docId: string; tipe: string }> = {};
  for (const d of docByTagihan) {
    if (d.tagihanId) docMap[d.tagihanId] = { docId: d.id, tipe: d.tipe };
  }

  // Total Tukar Faktur = jumlah sisa piutang yang dirujuk. Dokumen lama bisa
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

  // Himpunan id yang sudah dirujuk dokumen turunan (untuk status tampilan).
  const dirujukOlehPenagihan = new Set<string>();
  const dirujukOlehPesanan = new Set<string>();
  for (const r of semuaReferensi) {
    for (const ref of r.referensi) {
      if (r.tipe === "PENAGIHAN") dirujukOlehPenagihan.add(ref.refId);
      else if (r.tipe === "PESANAN") dirujukOlehPesanan.add(ref.refId);
    }
  }

  return (
    <div className="space-y-6">
      <PenjualanContent
        initialTab={initialTab}
        summary={{
          belumDibayar: Number(belumDibayar._sum.sisa ?? 0),
          belumDibayarCount: belumDibayar._count.id,
          telatDibayar: Number(telatDibayar._sum.sisa ?? 0),
          telatDibayarCount: telatDibayar._count.id,
          pelunasan30Hari: Number(pelunasan30._sum.jumlah ?? 0),
          pelunasan30Count: pelunasan30._count.id,
        }}
        rows={rows.map((t) => ({
          kind: "tagihan" as const,
          id: t.id,
          docId: (docMap[t.id]?.docId ?? null) as string | null,
          tanggal: t.tanggal.toISOString(),
          noInvoice: t.noInvoice,
          jenis: t.jenis,
          dokumen: t.dokumen,
          pihak: t.pihak,
          keterangan: t.keterangan,
          jatuhTempo: t.jatuhTempo?.toISOString() ?? null,
          status: t.status as "BELUM_LUNAS" | "LUNAS_SEBAGIAN" | "LUNAS",
          docStatus: null,
          sisa: Number(t.sisa),
          jumlah: Number(t.jumlah),
        }))}
        docs={docs.map((d) => {
          // Normalisasi status lama ke kosakata Mekari (Pesanan/Penawaran: Belum Ditagih <-> Selesai).
          let status = d.status;
          if (d.tipe === "PESANAN" || d.tipe === "PENAWARAN") {
            if (status === "TERBUKA" || status === "PESANAN" || status === "PESANAN_PROFORMA") status = "BELUM_DITAGIH";
            else if (status === "DITUTUP") status = "SELESAI";
            // Pesanan yang sudah masuk pengiriman / sudah ditagih bukan lagi Belum Ditagih.
            if (d.tipe === "PESANAN" && status === "BELUM_DITAGIH") {
              if ((d._count?.pengiriman ?? 0) > 0 || dirujukOlehPenagihan.has(d.id)) status = "SELESAI";
            }
            // Penawaran yang sudah jadi pesanan / langsung ditagih -> Selesai.
            if (d.tipe === "PENAWARAN" && status === "BELUM_DITAGIH") {
              if (dirujukOlehPesanan.has(d.id) || dirujukOlehPenagihan.has(d.id)) status = "SELESAI";
            }
          }
          return {
            id: d.id,
            tipe: d.tipe,
            noDokumen: d.noDokumen,
            pelanggan: d.pelanggan.nama,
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
        kirim={kirim.map((p) => {
          // Pengiriman baru = Belum Ditagih; menjadi Selesai setelah pesanan asalnya ditagih.
          const status = dirujukOlehPenagihan.has(p.pesanan.id) ? "SELESAI" : "BELUM_DITAGIH";
          return {
            id: p.id,
            noPengiriman: p.noPengiriman,
            pesananId: p.pesanan.id,
            pesananNo: p.pesanan.noDokumen,
            pelanggan: p.pelanggan.nama,
            tanggal: (p.tanggalPengiriman ?? p.createdAt).toISOString(),
            jumlahItem: p._count.items,
            status,
            pesan: p.pesan,
            memo: p.memo,
            lampiranCount: p._count.lampiran,
          };
        })}
      />
    </div>
  );
}
