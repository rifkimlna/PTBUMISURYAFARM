import { prisma } from "@/lib/prisma";
import { hitungStokSaatIni, tentukanStatusStok } from "@/lib/persediaan";
import type { KatalogBibit } from "@/lib/katalog-bibit";

/**
 * Ambil katalog bibit dari database untuk halaman publik.
 * Mengembalikan `error: true` bila database gagal diakses agar halaman
 * bisa menampilkan status jujur, bukan data contoh palsu.
 */
export async function ambilKatalogBibit(
  limit?: number
): Promise<{ items: KatalogBibit[]; error: boolean }> {
  try {
    const rows = await prisma.persediaanBarang.findMany({
      where: { kategori: "Bibit/Benih" },
      orderBy: { createdAt: "desc" },
      ...(limit ? { take: limit } : {}),
    });

    const agg = rows.length
      ? await prisma.riwayatStok.groupBy({
          by: ["barangId", "jenis"],
          where: { barangId: { in: rows.map((r) => r.id) } },
          _sum: { jumlah: true },
        })
      : [];

    const items: KatalogBibit[] = rows.map((b) => {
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

    return { items, error: false };
  } catch (e) {
    console.error("[Katalog] Gagal memuat data publik:", e);
    return { items: [], error: true };
  }
}
