import { prisma } from "@/lib/prisma";
import { DOKUMEN_PENJUALAN_STATUS_SAH } from "@/lib/piutang-rules";
import { getHppMutasiStok } from "@/lib/hpp-stok-server";
import { AKUN_PENDAPATAN_BY_JENIS } from "@/lib/penjualan-server";

const num = (v: unknown) => Number(v ?? 0);

const NAMA_PENDAPATAN_FALLBACK: Record<string, string> = {
  "4101": "Pendapatan Penjualan Hasil Kebun",
  "4102": "Pendapatan Penjualan Ternak (Ayam)",
  "4104": "Pendapatan Lain-lain",
};

function isPendapatan(kodeAkun: string | null | undefined): boolean {
  if (!kodeAkun) return false;
  if (kodeAkun.startsWith("31")) return false;
  return kodeAkun.startsWith("4");
}

function isTerimaPiutang(t: { tag?: string | null; kategori?: string | null }): boolean {
  if (t.tag === "TERIMA_PIUTANG") return true;
  if (t.kategori?.trim().toLowerCase() === "penerimaan piutang usaha") return true;
  return false;
}

// Pelunasan utang bukan beban: kurangi kas/bank dan kewajiban (2101).
// Penanda utama relasi tagihan HUTANG; tag BAYAR_UTANG, golongan akun
// "Pelunasan Hutang", dan kategori pelunasan dipakai untuk data lama.
function isPelunasanUtang(
  t: { tag?: string | null; kategori?: string | null; tagihan?: { tipe?: string | null } | null },
  golongan?: string | null
): boolean {
  if (t.tag === "BAYAR_UTANG") return true;
  if (t.tagihan?.tipe === "HUTANG") return true;
  if (golongan === "Pelunasan Hutang") return true;
  const kategori = t.kategori?.trim().toLowerCase();
  return (
    kategori === "pelunasan hutang usaha" ||
    kategori === "pelunasan utang usaha" ||
    kategori === "pembayaran utang" ||
    kategori === "bayar utang"
  );
}

function isBebanNonHpp(kodeAkun: string | null | undefined): boolean {
  if (!kodeAkun) return false;
  if (!kodeAkun.startsWith("5")) return false;
  if (kodeAkun.startsWith("52")) return false;
  return true;
}

export type RincianPendapatanBeban = {
  pendapatan: {
    total: number;
    items: { kode: string; nama: string; nilai: number }[];
  };
  beban: {
    total: number;
    items: { golongan: string; nilai: number }[];
  };
};

async function hitungLabaRugi(start: Date, end: Date, includeRincian: boolean) {
  const [akunDb, dokumenPenjualan, transaksiKas, fakturPembelianItems, hppMutasi] = await Promise.all([
    prisma.akunCOA.findMany({ where: { isActive: true }, select: { kode: true, nama: true, golongan: true } }),
    prisma.dokumenPenjualan.findMany({
      where: { tipe: "PENAGIHAN", status: { in: [...DOKUMEN_PENJUALAN_STATUS_SAH] }, tanggal: { gte: start, lte: end } },
      select: { total: true, tagihan: { select: { jenis: true } } },
    }),
    prisma.transaksiKas.findMany({
      where: { tanggal: { gte: start, lte: end } },
      select: {
        tipe: true,
        kodeAkun: true,
        jumlah: true,
        tag: true,
        kategori: true,
        tagihan: { select: { tipe: true } },
      },
    }),
    prisma.fakturPembelianItem.findMany({
      where: { faktur: { tanggal: { gte: start, lte: end } }, kodeAkun: { startsWith: "5" } },
      select: { jumlah: true, kodeAkun: true, deskripsi: true },
    }),
    getHppMutasiStok(start, end),
  ]);

  const akunMap = new Map(akunDb.map(a => [a.kode, { nama: a.nama, golongan: a.golongan }]));

  const pendapatanFaktur = dokumenPenjualan.reduce((s, d) => s + num(d.total), 0);
  const bebanFakturPembelian = fakturPembelianItems.reduce((s, i) => s + num(i.jumlah), 0);

  let totalPendapatan = pendapatanFaktur;
  const totalHpp = hppMutasi.totalHpp;
  let totalBeban = bebanFakturPembelian;

  const missingHppItems = hppMutasi.missingHppItems;

  const pendapatanDetails = new Map<string, { nama: string; nilai: number }>();
  const bebanDetails = new Map<string, { nama: string; nilai: number }>();
  const pendapatanPerAkun = new Map<string, { kode: string; nama: string; nilai: number }>();
  const bebanPerGolongan = new Map<string, number>();

  const tambahPendapatanRincian = (kode: string, nama: string, nilai: number) => {
    const cur = pendapatanPerAkun.get(kode) ?? { kode, nama, nilai: 0 };
    cur.nilai += nilai;
    pendapatanPerAkun.set(kode, cur);
  };
  const tambahBebanRincian = (golongan: string | undefined, nilai: number) => {
    const key = golongan?.trim() || "Beban Lainnya";
    bebanPerGolongan.set(key, (bebanPerGolongan.get(key) ?? 0) + nilai);
  };

  if (includeRincian) {
    for (const d of dokumenPenjualan) {
      const jenisKey = d.tagihan?.jenis && d.tagihan.jenis in AKUN_PENDAPATAN_BY_JENIS
        ? (d.tagihan.jenis as keyof typeof AKUN_PENDAPATAN_BY_JENIS)
        : "LAINNYA";
      const kode = AKUN_PENDAPATAN_BY_JENIS[jenisKey] ?? AKUN_PENDAPATAN_BY_JENIS.LAINNYA;
      const nama = akunMap.get(kode)?.nama ?? NAMA_PENDAPATAN_FALLBACK[kode] ?? "Pendapatan Lainnya";
      tambahPendapatanRincian(kode, nama, num(d.total));
    }
  }

  // Pendapatan dari kas pemasukan
  for (const t of transaksiKas) {
    const jumlah = num(t.jumlah);
    if (t.tipe === "PEMASUKAN" && isPendapatan(t.kodeAkun) && !isTerimaPiutang(t)) {
      totalPendapatan += jumlah;
      const kode = t.kodeAkun ?? "";
      const nama = akunMap.get(kode)?.nama ?? t.kategori ?? kode;
      const pCur = pendapatanDetails.get(kode) ?? { nama, nilai: 0 };
      pCur.nilai += jumlah;
      pendapatanDetails.set(kode, pCur);
      if (includeRincian) tambahPendapatanRincian(kode, nama, jumlah);
    } else if (t.tipe === "PENGELUARAN") {
      const gol = akunMap.get(t.kodeAkun ?? "")?.golongan;
      // Pelunasan utang mengurangi kas + kewajiban, bukan beban Laba Rugi.
      // Deteksi lewat relasi tagihan HUTANG (tag bisa null), tag BAYAR_UTANG,
      // atau golongan akun 5501 Pelunasan Hutang.
      if (isPelunasanUtang(t, gol)) continue;
      // HPP tidak lagi dari kas, kini dari stok penjualan
      if (isBebanNonHpp(t.kodeAkun)) {
        totalBeban += jumlah;
        const kode = t.kodeAkun ?? "";
        const nama = akunMap.get(kode)?.nama ?? t.kategori ?? kode;
        const cur = bebanDetails.get(kode) ?? { nama, nilai: 0 };
        cur.nilai += jumlah;
        bebanDetails.set(kode, cur);
        if (includeRincian) tambahBebanRincian(gol, jumlah);
      }
    }
  }

  // Beban dari faktur pembelian
  for (const i of fakturPembelianItems) {
    const jumlah = num(i.jumlah);
    const kode = i.kodeAkun ?? "";
    const namaBase = akunMap.get(kode)?.nama ?? i.deskripsi ?? kode;
    const key = kode;
    const nama = namaBase;
    const cur = bebanDetails.get(key) ?? { nama, nilai: 0 };
    cur.nilai += jumlah;
    bebanDetails.set(key, cur);
    if (includeRincian) tambahBebanRincian(akunMap.get(kode)?.golongan, jumlah);
  }

  let rincian: RincianPendapatanBeban | undefined;
  if (includeRincian) {
    // HPP tidak berasal dari golongan COA biasa (dihitung dari mutasi stok),
    // tetapi tetap ditampilkan agar seluruh biaya besar terlihat di grafik.
    if (totalHpp > 0) {
      bebanPerGolongan.set(
        "Harga Pokok Penjualan (HPP)",
        (bebanPerGolongan.get("Harga Pokok Penjualan (HPP)") ?? 0) + totalHpp
      );
    }
    rincian = {
      pendapatan: {
        total: totalPendapatan,
        items: [...pendapatanPerAkun.values()].sort((a, b) => b.nilai - a.nilai),
      },
      beban: {
        total: totalBeban + totalHpp,
        items: [...bebanPerGolongan.entries()]
          .map(([golongan, nilai]) => ({ golongan, nilai }))
          .sort((a, b) => b.nilai - a.nilai),
      },
    };
  }

  const labaBersih = totalPendapatan - totalHpp - totalBeban;
  return { totalPendapatan, totalHpp, totalBeban, labaBersih, pendapatanDetails, bebanDetails, missingHppItems, rincian };
}

export async function getLabaRugi(start: Date, end: Date) {
  const { rincian: _rincian, ...result } = await hitungLabaRugi(start, end, false);
  void _rincian;
  return result;
}

export async function getRincianPendapatanBeban(start: Date, end: Date): Promise<RincianPendapatanBeban> {
  const result = await hitungLabaRugi(start, end, true);
  return result.rincian!;
}
