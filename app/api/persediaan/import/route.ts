import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuthAndRole } from "@/lib/auth";
import { kategoriPersediaanList } from "@/lib/validations/persediaanValidation";
import { formatKodeProduk, getMaxKodeProdukNumber } from "@/lib/persediaan";
import { successResponse, errorResponse, zodErrorResponse } from "@/lib/api-response";

const barisSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  kode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^BRG-\d{3,}$/, "Kode harus format BRG-001")
    .optional()
    .nullable(),
  kategori: z.string().trim().max(50).optional().nullable(),
  satuan: z.string().trim().max(20).optional().nullable(),
  stokAwal: z.coerce.number().int().min(0).max(1_000_000).optional().nullable(),
  hargaBeli: z.coerce.number().nonnegative().max(10_000_000_000).optional().nullable(),
  hargaJual: z.coerce.number().nonnegative().max(10_000_000_000).optional().nullable(),
});

const bodySchema = z.object({
  rows: barisSchema.array().min(1, "Minimal 1 baris").max(500, "Maksimal 500 baris sekaligus"),
});

// POST /api/persediaan/import - tambah banyak produk sekaligus (dari CSV).
// Baris duplikat (kode sudah dipakai) dilewati dan dilaporkan, bukan gagal total.
export async function POST(req: NextRequest) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN_KEUANGAN"]);
  if (auth instanceof Response) return auth;

  try {
    const body = await req.json();
    const parsed = bodySchema.parse(body);

    const dilewati: Array<{ baris: number; alasan: string }> = [];
    const kodeEksplisit = parsed.rows
      .map((r) => r.kode)
      .filter((kode): kode is string => !!kode);

    const existing =
      kodeEksplisit.length > 0
        ? await prisma.persediaanBarang.findMany({
            where: { id: { in: [...new Set(kodeEksplisit)] } },
            select: { id: true },
          })
        : [];
    const dipakai = new Set(existing.map((item) => item.id));
    const kodePerBaris = new Map<number, string>();
    const barisDilewati = new Set<number>();

    // Pass 1: kunci kode eksplisit lebih dulu agar kode otomatis tidak menabraknya.
    for (let i = 0; i < parsed.rows.length; i++) {
      const kode = parsed.rows[i].kode;
      if (!kode) continue;
      if (dipakai.has(kode)) {
        dilewati.push({ baris: i + 1, alasan: `Kode ${kode} sudah dipakai` });
        barisDilewati.add(i);
        continue;
      }
      dipakai.add(kode);
      kodePerBaris.set(i, kode);
    }

    // Pass 2: isi kode otomatis berurutan, lalu buat semua produk sekali query.
    let nomorBerikutnya = (await getMaxKodeProdukNumber(prisma)) + 1;
    const data: Array<{
      id: string;
      namaBarang: string;
      kategori: string;
      stokAwal: number;
      satuan: string;
      hargaSatuan: number;
      tipeProduk: string;
      hargaBeli: number | null;
      hargaJual: number | null;
      batasMinimum: number;
    }> = [];

    for (let i = 0; i < parsed.rows.length; i++) {
      if (barisDilewati.has(i)) continue;
      const r = parsed.rows[i];
      let kode = kodePerBaris.get(i);
      if (!kode) {
        do {
          kode = formatKodeProduk(nomorBerikutnya++);
        } while (dipakai.has(kode));
        dipakai.add(kode);
      }

      const kategori =
        r.kategori && r.kategori.length > 0 ? r.kategori : kategoriPersediaanList[0];
      const hargaJual = r.hargaJual ?? null;
      const hargaBeli = r.hargaBeli ?? null;
      data.push({
        id: kode,
        namaBarang: r.nama,
        kategori,
        stokAwal: r.stokAwal ?? 0,
        satuan: r.satuan && r.satuan.length > 0 ? r.satuan : "pcs",
        hargaSatuan: hargaJual ?? hargaBeli ?? 0,
        tipeProduk: "BARANG",
        hargaBeli,
        hargaJual,
        batasMinimum: 0,
      });
    }

    if (data.length > 0) {
      await prisma.persediaanBarang.createMany({ data });
    }

    return successResponse(
      { dibuat: data.length, dilewati },
      `Import selesai: ${data.length} produk dibuat${dilewati.length > 0 ? `, ${dilewati.length} baris dilewati` : ""}`,
      201
    );
  } catch (e) {
    if (e instanceof ZodError) return zodErrorResponse(e);
    return errorResponse(e instanceof Error ? e.message : "Gagal import produk", 500);
  }
}
