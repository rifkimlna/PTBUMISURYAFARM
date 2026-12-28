// Service Laporan Laba Rugi PT Bumi Surya Farm (KHUSUS modul Laporan Laba Rugi).
// JANGAN diimpor dari Client Component — hanya Server Component & API route.
//
// Data aktual database, tanpa dummy (periode = rentang, bukan kumulatif):
// - Penjualan (4101, 4102, 4104): DokumenPenjualan PENAGIHAN (by tanggal dokumen,
//   jenis -> kode via AKUN_PENDAPATAN_BY_JENIS) + TransaksiKas PEMASUKAN tunai
//   langsung (tagihanId null, kode 4101/4102/4104). Penerimaan piutang (4105 / kas
//   bertagihan) DIKECUALIKAN agar tidak ganda dengan penjualan yang sudah
//   diakui saat penagihan.
// - Diskon Penjualan: agregat diskon per baris item Penagihan. Retur: belum
//   ada modelnya -> Rp 0 + catatan.
// - HPP: nilai barang KELUAR (RiwayatStok KELUAR x harga satuan) dalam periode.
// - Diskon Pembelian: agregat diskon per baris item FakturPembelian.
// - Biaya (diitung SEKALI per kejadian akuntansi):
//     * Biaya.tanggal dalam periode (tunai maupun hutang — kaki kas/tagihan
//       yang tertaut dikecualikan dari sumber lain);
//     * TransaksiKas PENGELUARAN tanpa tagihan, kecuali kaki akuisisi aset,
//       pembelian persediaan (1105-1107 / 12xx), dan yang tertaut ke Biaya.
// - Operasional vs Lainnya via golongan COA: "Pelunasan Hutang" (5501) masuk
//   Biaya Lainnya; sisanya Operasional. Utang HUTANG terbentuk tanpa dokumen
//   pendukung (tanpa Faktur/Biaya/Aset) masuk Biaya Lainnya + catatan.
// - Pendapatan Lainnya: kas 4104 + kas pemasukan tanpa mapping.
// - Laba Bersih -> Total Komprehensif (sistem belum punya OCI) + catatan.

import { prisma } from "@/lib/prisma";
import { kodeAkunByNama } from "@/lib/coa";
import { AKUN_PENDAPATAN_BY_JENIS } from "@/lib/penjualan-server";
import { getLabaRugi } from "@/lib/laba-rugi-common";
import type {
  LabaRugiBaris,
  LabaRugiKelompok,
  LabaRugiPeriode,
  LabaRugiSnapshot,
} from "@/lib/laba-rugi-types";

export { LABA_RUGI_PERIODE, LABA_RUGI_PERIODE_LABEL } from "@/lib/laba-rugi-types";
export type { LabaRugiBaris, LabaRugiKelompok, LabaRugiPeriode, LabaRugiSnapshot } from "@/lib/laba-rugi-types";

// ---------- Rentang periode (kalender lokal, pola yang sama dengan Neraca) ----------

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function endOfDay(d: Date) {
  const x = startOfDay(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function fmtTgl(d: Date) {
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export function resolveLabaRugiRange(
  periode: LabaRugiPeriode,
  dari?: string,
  sampai?: string
): { start: Date; end: Date; label: string } {
  const now = new Date();
  const today = startOfDay(now);

  switch (periode) {
    case "hari-ini":
      return { start: today, end: endOfDay(now), label: fmtTgl(today) };
    case "minggu-ini": {
      const dow = (today.getDay() + 6) % 7; // Senin = 0
      const s = addDays(today, -dow);
      const e = addDays(s, 6);
      return { start: s, end: endOfDay(e), label: `${fmtTgl(s)} – ${fmtTgl(e)}` };
    }
    case "bulan-ini": {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return { start: s, end: endOfDay(last), label: `${fmtTgl(s)} – ${fmtTgl(last)}` };
    }
    case "triwulan-ini": {
      const q = Math.floor(now.getMonth() / 3);
      const s = new Date(now.getFullYear(), q * 3, 1);
      const last = new Date(s.getFullYear(), s.getMonth() + 3, 0);
      return { start: s, end: endOfDay(last), label: `${fmtTgl(s)} – ${fmtTgl(last)}` };
    }
    case "tahun-ini": {
      const s = new Date(now.getFullYear(), 0, 1);
      const last = new Date(now.getFullYear(), 11, 31);
      return { start: s, end: endOfDay(last), label: `${fmtTgl(s)} – ${fmtTgl(last)}` };
    }
    case "bulan-lalu": {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const last = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: s, end: endOfDay(last), label: `${fmtTgl(s)} – ${fmtTgl(last)}` };
    }
    case "tahun-lalu": {
      const s = new Date(now.getFullYear() - 1, 0, 1);
      const last = new Date(now.getFullYear() - 1, 11, 31);
      return { start: s, end: endOfDay(last), label: `${fmtTgl(s)} – ${fmtTgl(last)}` };
    }
    case "per-bulan-tahun-ini": {
      const s = new Date(now.getFullYear(), 0, 1);
      const last = new Date(now.getFullYear(), 11, 31);
      return { start: s, end: endOfDay(last), label: `Januari – Desember ${now.getFullYear()}` };
    }
    case "custom": {
      if (!dari || !sampai) throw new Error("Periode custom membutuhkan tanggal mulai & tanggal akhir");
      const s = startOfDay(new Date(dari));
      const e = new Date(sampai);
      if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()))
        throw new Error("Tanggal custom tidak valid");
      if (endOfDay(e) < s) throw new Error("Tanggal akhir tidak boleh lebih awal dari tanggal mulai");
      return { start: s, end: endOfDay(e), label: `${fmtTgl(s)} – ${fmtTgl(e)}` };
    }
  }
}

/** Rentang tiap bulan Januari s/d bulan berjalan (bulan depan belum terjadi). */
export function monthRangesOfCurrentYear(): { start: Date; end: Date; label: string }[] {
  const now = new Date();
  const out: { start: Date; end: Date; label: string }[] = [];
  for (let m = 0; m <= now.getMonth(); m++) {
    const s = new Date(now.getFullYear(), m, 1);
    const last = new Date(now.getFullYear(), m + 1, 0);
    out.push({
      start: s,
      end: endOfDay(last),
      label: last.toLocaleDateString("id-ID", { month: "long", year: "numeric" }),
    });
  }
  return out;
}

// ---------- Perhitungan snapshot ----------

const NAMA_AKUN_FALLBACK: Record<string, string> = {
  "4101": "Pendapatan Penjualan Hasil Kebun",
  "4102": "Pendapatan Penjualan Ternak (Ayam)",
  "4104": "Pendapatan Lain-lain",
};

function kelompok(judul: string, map: Map<string, { nama: string; nilai: number }>): LabaRugiKelompok {
  const baris: LabaRugiBaris[] = [...map.entries()]
    .sort()
    .filter(([, v]) => v.nilai !== 0)
    .map(([kode, v]) => ({ kode, nama: v.nama, nilai: Math.round((v.nilai) * 100) / 100 }));
  return { judul, baris, total: baris.reduce((s, b) => s + b.nilai, 0) };
}

export async function getLabaRugiSnapshot(
  start: Date,
  end: Date,
  periode: LabaRugiPeriode,
  label: string
): Promise<LabaRugiSnapshot> {
  const dalam = { gte: start, lte: end };
  const num = (v: unknown) => Math.round(Number(v ?? 0) * 100) / 100;

  const [penagihan, kasMasuk, stokKeluar, stokMasuk, faktur, biayaList, kasKeluar, asetKasIds, asetTagihanIds, biayaKasIds, hutangLepas, akunDb, asetLepas] =
    await Promise.all([
      prisma.dokumenPenjualan.findMany({
        where: { tipe: "PENAGIHAN", tanggal: dalam },
        select: {
          total: true,
          tagihan: { select: { jenis: true } },
          items: { select: { kuantitas: true, harga: true, diskonPersen: true } },
        },
      }),
      prisma.transaksiKas.findMany({
        where: { tipe: "PEMASUKAN", tanggal: dalam, tagihanId: null },
        select: { kodeAkun: true, kategori: true, jumlah: true },
      }),
      prisma.riwayatStok.findMany({
        where: { jenis: "KELUAR", tanggal: dalam },
        select: {
          jumlah: true,
          barangId: true,
          barang: { select: { hargaSatuan: true, hargaBeli: true, hargaRataRataManual: true } },
        },
      }),
      prisma.riwayatStok.findMany({
        where: { jenis: "MASUK", tanggal: { lte: end } },
        select: { barangId: true, jumlah: true, nilaiPerSatuan: true },
      }),
      prisma.fakturPembelian.findMany({
        where: { tanggal: dalam },
        select: { items: { select: { kuantitas: true, harga: true, diskonPersen: true } } },
      }),
      prisma.biaya.findMany({
        // Biaya tunai selalu punya transaksiKasId dan biaya hutang punya
        // tagihanId. Baris dengan keduanya null adalah sisa data yatim
        // (kasnya sudah dihapus via ON DELETE SET NULL) -> jangan dihitung.
        where: {
          tanggal: dalam,
          OR: [{ transaksiKasId: { not: null } }, { tagihanId: { not: null } }],
        },
        select: { kodeAkun: true, kategori: true, jumlah: true },
      }),
      prisma.transaksiKas.findMany({
        where: { tipe: "PENGELUARAN", tanggal: dalam, tagihanId: null },
        select: { id: true, kodeAkun: true, kategori: true, jumlah: true },
      }),
      prisma.aset.findMany({ where: { transaksiKasId: { not: null } }, select: { transaksiKasId: true } }),
      prisma.aset.findMany({ where: { tagihanId: { not: null } }, select: { tagihanId: true } }),
      prisma.biaya.findMany({ where: { transaksiKasId: { not: null } }, select: { transaksiKasId: true } }),
      prisma.tagihan.findMany({
        where: { tipe: "HUTANG", tanggal: dalam, fakturPembelian: null, biaya: null },
        select: { id: true, pihak: true, jumlah: true },
      }),
      prisma.akunCOA.findMany({
        where: { isActive: true },
        select: { kode: true, nama: true, golongan: true, kelompok: true },
      }),
      prisma.aset.findMany({
        where: {
          OR: [{ statusAset: "DIJUAL" }, { statusAset: "DILEPAS" }],
          tanggalLepas: dalam,
        },
        select: { untungRugi: true },
      }),
    ]);

  const coa = new Map(akunDb.map((a) => [a.kode, a]));
  const kodeByNama = new Map(
    akunDb.map((a) => [a.nama.trim().toLowerCase(), a.kode])
  );
  // Resolve kategori -> kode: kode tersimpan dulu, lalu statis, lalu DB
  // (agar akun baru dari Daftar Akun tetap masuk laporan walau kodeAkun null).
  const kodeOf = (kodeTersimpan: string | null | undefined, tipe: "PEMASUKAN" | "PENGELUARAN", kategori: string) =>
    kodeTersimpan?.trim() ||
    kodeAkunByNama(tipe, kategori) ||
    kodeByNama.get(kategori.trim().toLowerCase()) ||
    "";
  const namaAkun = (kode: string) =>
    coa.get(kode)?.nama ?? NAMA_AKUN_FALLBACK[kode] ?? `Akun ${kode}`;
  const golOf = (kode: string) => coa.get(kode)?.golongan ?? "";
  // Resolve kode sistem dari NAMA akun (tahan terhadap penomoran ulang COA).
  const KODE_TERIMA_PIUTANG = kodeByNama.get("penerimaan piutang usaha") ?? "4105";
  const KODE_LUNAS_HUTANG = kodeByNama.get("pelunasan hutang usaha");
  const KODE_PENDAPATAN: Record<string, string> = {
    HASIL_KEBUN: kodeByNama.get("pendapatan penjualan hasil kebun") ?? AKUN_PENDAPATAN_BY_JENIS.HASIL_KEBUN,
    TERNAK: kodeByNama.get("pendapatan penjualan ternak (ayam)") ?? AKUN_PENDAPATAN_BY_JENIS.TERNAK,
    LAINNYA: kodeByNama.get("pendapatan lain-lain") ?? AKUN_PENDAPATAN_BY_JENIS.LAINNYA,
  };

  let catatan: string[] = [];
  const tambah = (map: Map<string, { nama: string; nilai: number }>, kode: string, nama: string, nilai: number) => {
    const cur = map.get(kode) ?? { nama, nilai: 0 };
    cur.nilai += nilai;
    map.set(kode, cur);
  };

  // --- Pendapatan penjualan ---
  const penjualanMap = new Map<string, { nama: string; nilai: number }>();
  let diskonPenjualan = 0;
  for (const d of penagihan) {
    const kode = KODE_PENDAPATAN[(d.tagihan?.jenis ?? "LAINNYA")] ?? KODE_PENDAPATAN.LAINNYA;
    tambah(penjualanMap, kode, namaAkun(kode), num(d.total));
    for (const it of d.items) {
      diskonPenjualan += Number(it.kuantitas) * Number(it.harga) * (Number(it.diskonPersen) / 100);
    }
  }
  diskonPenjualan = Math.round((diskonPenjualan) * 100) / 100;

  const pendapatanLainMap = new Map<string, { nama: string; nilai: number }>();
  let piutangTertagih = 0;
  // Tambahkan untung/rugi pelepasan aset ke Pendapatan Lainnya
  let untungRugiAset = 0;
  for (const a of asetLepas) {
    untungRugiAset += Number(a.untungRugi ?? 0);
  }
  if (untungRugiAset !== 0) {
    tambah(pendapatanLainMap, "4109", "Lain-lain - Untung/Rugi Pelepasan Aset", untungRugiAset);
  }
  for (const k of kasMasuk) {
    // Hindari double counting penjualan aset yang sudah diakui via untung/rugi
    if (k.kategori?.includes("Penjualan Aset Tetap")) continue;
    const kode = kodeOf(k.kodeAkun, "PEMASUKAN", k.kategori);
    const nilai = num(k.jumlah);
    // Setoran modal 31xx bukan pendapatan — dikecualikan (masuk Perubahan Modal).
    if (kode.startsWith("31")) continue;
    if (kode === KODE_TERIMA_PIUTANG) {
      piutangTertagih += nilai; // penerimaan piutang: bukan pendapatan baru
    } else if (kode.startsWith("41") && golOf(kode) === "Pendapatan Usaha") {
      tambah(penjualanMap, kode, namaAkun(kode), nilai); // penjualan tunai langsung
    } else if (kode) {
      tambah(pendapatanLainMap, kode, namaAkun(kode), nilai);
    } else {
      tambah(pendapatanLainMap, "(tanpa kode)", k.kategori || "Pemasukan lain", nilai);
      catatan.push("Ada pemasukan tunai tanpa mapping COA — disajikan di Pendapatan Lainnya.");
    }
  }
  const penjualan = kelompok("Pendapatan dari Penjualan", penjualanMap);
  const returPenjualan = 0;
  catatan.push("Retur penjualan disajikan Rp 0 karena belum ada pencatatan retur di sistem.");
  let totalPendapatan = penjualan.total - diskonPenjualan - returPenjualan;

  // --- HPP berdasarkan biaya perolehan dari RiwayatStok MASUK ---
  const avgCostMap = new Map<string, { qty: number; nilai: number }>();
  for (const m of stokMasuk) {
    if (!m.nilaiPerSatuan) continue;
    const key = m.barangId;
    const qty = Number(m.jumlah);
    const nilai = qty * Number(m.nilaiPerSatuan);
    const cur = avgCostMap.get(key) ?? { qty: 0, nilai: 0 };
    cur.qty += qty;
    cur.nilai += nilai;
    avgCostMap.set(key, cur);
  }
  let hppNilai = 0;
  let hppItem = 0;
  for (const r of stokKeluar) {
    const key = r.barangId;
    const qty = Number(r.jumlah);
    hppItem += qty;
    const avg = avgCostMap.get(key);
    let harga = 0;
    if (avg && avg.qty > 0) {
      harga = avg.nilai / avg.qty;
    } else {
      harga = Number(r.barang?.hargaRataRataManual ?? r.barang?.hargaSatuan ?? r.barang?.hargaBeli ?? 0);
    }
    hppNilai += Math.round((qty * harga) * 100) / 100;
  }
  let diskonPembelian = 0;
  for (const f of faktur) {
    for (const it of f.items) {
      diskonPembelian += Number(it.kuantitas) * Number(it.harga) * (Number(it.diskonPersen) / 100);
    }
  }
  diskonPembelian = Math.round((diskonPembelian) * 100) / 100;
  let hpp = kelompok(
    "Harga Pokok Penjualan",
    new Map(hppNilai !== 0 ? [["HPP", { nama: "Harga Pokok Penjualan", nilai: hppNilai }]] : [])
  );
  if (hppItem > 0) catatan.push(`HPP dihitung dari ${hppItem} satuan barang keluar x harga satuan.`);
  else catatan.push("Belum ada barang keluar pada periode ini sehingga HPP Rp 0.");
  let totalHpp = hpp.total - diskonPembelian;
  let labaKotor = totalPendapatan - totalHpp;

  // --- Biaya (sekali hitung per kejadian) ---
  const asetKas = new Set(asetKasIds.map((a) => a.transaksiKasId));
  const biayaKas = new Set(biayaKasIds.map((b) => b.transaksiKasId));
  const asetHutang = new Set(asetTagihanIds.map((a) => a.tagihanId));

  const operasionalMap = new Map<string, { nama: string; nilai: number }>();
  const lainnyaMap = new Map<string, { nama: string; nilai: number }>();
  const golonganOf = (kode: string) => coa.get(kode)?.golongan ?? "";
  const taruhBeban = (kode: string, nama: string, nilai: number, asal: string) => {
    if (nilai === 0) return;
    if (golonganOf(kode) === "Pelunasan Hutang") {
      tambah(lainnyaMap, kode, nama, nilai);
    } else {
      if (!coa.get(kode)) {
        tambah(operasionalMap, "(tanpa kode)", `${nama} (${asal})`, nilai);
        catatan.push(`Ada beban tanpa mapping COA (“${nama}”) — disajikan di Biaya Operasional.`);
      } else {
        tambah(operasionalMap, kode, nama, nilai);
      }
    }
  };

  for (const b of biayaList) {
    const kode = b.kodeAkun?.trim() || "";
    taruhBeban(kode, kode ? namaAkun(kode) : b.kategori, num(b.jumlah), "Biaya");
  }
  for (const k of kasKeluar) {
    if (asetKas.has(k.id) || biayaKas.has(k.id)) continue; // kaki aset / kaki biaya tunai
    const kode = kodeOf(k.kodeAkun, "PENGELUARAN", k.kategori);
    // Mutasi modal 31xx (mis. prive) bukan beban — dikecualikan.
    if (kode.startsWith("31")) continue;
    if (golOf(kode) === "Persediaan") continue; // pembelian persediaan
    if (/^12/.test(kode)) continue; // akuisisi aset tetap
    taruhBeban(kode, kode ? namaAkun(kode) : k.kategori, num(k.jumlah), "Kas");
  }

  // Utang terbentuk tanpa dokumen pendukung (tanpa Faktur/Biaya/Aset)
  let hutangTanpaDokumen = 0;
  for (const h of hutangLepas) {
    if (asetHutang.has(h.id)) continue; // kaki akuisisi aset kredit
    const nilai = num(h.jumlah);
    hutangTanpaDokumen += nilai;
    tambah(lainnyaMap, "HUTANG", `Utang tanpa dokumen — ${h.pihak}`, nilai);
  }
  if (lainnyaMap.has("HUTANG")) {
    catatan.push(
      `Utang Rp ${hutangTanpaDokumen.toLocaleString("id-ID")} terbentuk tanpa Faktur/Biaya/Aset pendukung (akun debit tidak diketahui) — disajikan di Biaya Lainnya.`
    );
  }

  let biayaOperasional = kelompok("Biaya Operasional", operasionalMap);
  if (biayaOperasional.baris.length === 0) catatan.push("Belum ada biaya operasional pada periode ini.");
  let totalBiayaOperasional = biayaOperasional.total;
  let operasionalBersih = labaKotor - totalBiayaOperasional;

  let pendapatanLainnya = kelompok("Pendapatan Lainnya", pendapatanLainMap);
  if (pendapatanLainnya.baris.length === 0) catatan.push("Belum ada pendapatan lainnya pada periode ini.");
  if (piutangTertagih > 0) {
    catatan.push(
      `Penerimaan piutang Rp ${piutangTertagih.toLocaleString("id-ID")} tidak dihitung sebagai pendapatan baru (sudah diakui saat penagihan).`
    );
  }
  let totalPendapatanLainnya = pendapatanLainnya.total;

  const biayaLainnya = kelompok("Biaya Lainnya", lainnyaMap);
  if (biayaLainnya.baris.length === 0) catatan.push("Belum ada biaya lainnya pada periode ini.");
  const totalBiayaLainnya = biayaLainnya.total;

  const labaBersih = operasionalBersih + totalPendapatanLainnya - totalBiayaLainnya;
  const totalKomprehensif = labaBersih;
  catatan.push("Sistem belum mencatat pendapatan komprehensif lain, sehingga total komprehensif sama dengan laba bersih.");

  // Samakan dengan perhitungan Neraca via fungsi bersama
  const { totalPendapatan: tpShared, totalHpp: hppShared, totalBeban: bebanShared, labaBersih: labaShared, pendapatanDetails, bebanDetails, missingHppItems = []   } = await getLabaRugi(start, end);
  // Override totals agar sama dengan Neraca
  totalPendapatan = tpShared;
  totalHpp = hppShared;
  labaKotor = totalPendapatan - totalHpp;
  totalBiayaOperasional = bebanShared;
  operasionalBersih = labaKotor - totalBiayaOperasional;
  const labaBersihFinal = labaShared;

  // Rapikan rincian agar sejalan dengan getLabaRugi
  // HPP dikosongkan
  hpp = kelompok("Harga Pokok Penjualan", new Map());
  // Pendapatan Lainnya dikosongkan
  pendapatanLainMap.clear();
  pendapatanLainnya = kelompok("Pendapatan Lainnya", pendapatanLainMap);
  totalPendapatanLainnya = 0;
  // Biaya Operasional dibangun dari bebanDetails
  const biayaOperasionalMap = new Map<string, { nama: string; nilai: number }>();
  for (const [key, v] of bebanDetails.entries()) {
    biayaOperasionalMap.set(key, { nama: v.nama, nilai: v.nilai });
  }
  biayaOperasional = kelompok("Biaya Operasional", biayaOperasionalMap);
  totalBiayaOperasional = biayaOperasional.total;
  operasionalBersih = labaKotor - totalBiayaOperasional;
  // Hapus catatan HPP lama
  catatan = catatan.filter(c => !c.includes("HPP dihitung dari"));

  catatan.push("Dikecualikan: penjualan aset (belum ada nilai buku).");
  // Catatan HPP hanya bila ada barang terjual tanpa nilai perolehan
  if (missingHppItems && missingHppItems.length > 0) {
    const uniq = new Map<string, number>();
    for (const it of missingHppItems) {
      const key = it.nama || it.barangId;
      uniq.set(key, (uniq.get(key) ?? 0) + it.qty);
    }
    for (const [nama, qty] of uniq.entries()) {
      catatan.push(`HPP belum dapat dihitung untuk ${nama}, qty ${qty}, belum ada nilai perolehan.`);
    }
  }
  catatan.push(`Laba Rugi disamakan dengan Laba Periode Berjalan Neraca: ${labaBersihFinal.toLocaleString("id-ID")}`);

  return {
    periode,
    start: start.toISOString(),
    end: end.toISOString(),
    label,
    penjualan,
    diskonPenjualan,
    returPenjualan,
    totalPendapatan,
    hpp,
    diskonPembelian,
    totalHpp,
    labaKotor,
    biayaOperasional,
    totalBiayaOperasional,
    operasionalBersih,
    pendapatanLainnya,
    totalPendapatanLainnya,
    biayaLainnya,
    totalBiayaLainnya,
    labaBersih: labaBersihFinal,
    totalKomprehensif: labaBersihFinal,
    catatan: [...new Set(catatan)],
  };
}

/** Snapshot per bulan (Januari s/d bulan berjalan) untuk "per-bulan-tahun-ini". */
export async function getLabaRugiBulanan(): Promise<LabaRugiSnapshot[]> {
  const out: LabaRugiSnapshot[] = [];
  for (const m of monthRangesOfCurrentYear()) {
    out.push(await getLabaRugiSnapshot(m.start, m.end, "per-bulan-tahun-ini", m.label));
  }
  return out;
}
