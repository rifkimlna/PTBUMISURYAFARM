import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthAndRole } from "@/lib/auth";
import { createTransaksiKasSchema, queryKeuanganSchema, updateTransaksiKasSchema } from "@/lib/validations/keuanganValidation";
import { kodeAkunByNama, SUMBER_DANA_KODE_MAP } from "@/lib/coa";
import { getKodeAkunByNamaFromDB } from "@/lib/coa-server";
import { getSaldoPerSumber, generateNoTransaksi } from "@/lib/keuangan-server";
import { successResponse, errorResponse, zodErrorResponse } from "@/lib/api-response";
import { ZodError } from "zod";
import type { Prisma } from "@/generated/prisma/client";

// GET /api/keuangan - SUPER_ADMIN, ADMIN only
export async function GET(req: NextRequest) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN"]);
  if (auth instanceof Response) return auth;

  try {
    const { searchParams } = new URL(req.url);
    const query = queryKeuanganSchema.parse({
      tipe: searchParams.get("tipe") || undefined,
      kategori: searchParams.get("kategori") || undefined,
      sumberDana: searchParams.get("sumberDana") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.TransaksiKasWhereInput = {};
    if (query.tipe) where.tipe = query.tipe;
    if (query.kategori) where.kategori = { contains: query.kategori };
    if (query.sumberDana) where.sumberDana = query.sumberDana;
    // Periode mencakup seluruh hari yang dipilih (dari 00:00 sampai 23:59:59)
    const dateRange: { gte?: Date; lte?: Date } = {};
    if (query.startDate) {
      const start = new Date(query.startDate);
      start.setHours(0, 0, 0, 0);
      dateRange.gte = start;
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      dateRange.lte = end;
    }
    if (query.startDate || query.endDate) where.tanggal = dateRange;

    // Ringkasan pemasukan/pengeluaran: TRANSFER dikecualikan (perpindahan
    // internal) dan setoran modal 31xx dikecualikan (bukan pendapatan/beban).
    // Saldo kas per sumber (getSaldoPerSumber) tetap mencakup 31xx karena
    // uangnya memang masuk Kas/Bank/Tabungan.
    const notFilter = where.NOT ? (Array.isArray(where.NOT) ? where.NOT : [where.NOT]) : [];
    const summaryWhere: Prisma.TransaksiKasWhereInput = {
      ...where,
      NOT: [...notFilter, { kodeAkun: { startsWith: "31" } }],
    };

    const [data, total, summary, perSumber] = await Promise.all([
      prisma.transaksiKas.findMany({
        where,
        skip,
        take: limit,
        orderBy: { tanggal: "desc" },
        include: {
          admin: { select: { id: true, nama: true, email: true } },
          bukti: { orderBy: { createdAt: "asc" } },
          _count: { select: { bukti: true } },
        },
      }),
      prisma.transaksiKas.count({ where }),
      prisma.transaksiKas.groupBy({ by: ["tipe"], where: summaryWhere, _sum: { jumlah: true } }),
      // Posisi dana per sumber: hanya ikut filter tanggal (abaikan filter tipe/kategori/sumber
      // tabel) agar ketiga sumber selalu tampil utuh dalam periode yang sama.
      // Transfer dihitung dari sumberDana (keluar) DAN sumberDanaTujuan (masuk).
      getSaldoPerSumber(query.startDate || query.endDate ? dateRange : undefined),
    ]);

    // Filter out TRANSFER from pemasukan/pengeluaran totals
    const filteredSummary = summary.filter((s) => s.tipe !== "TRANSFER");
    const totalMasuk = filteredSummary.find((s) => s.tipe === "PEMASUKAN")?._sum.jumlah ?? 0;
    const totalKeluar = filteredSummary.find((s) => s.tipe === "PENGELUARAN")?._sum.jumlah ?? 0;

    return successResponse({
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      summary: {
        pemasukan: totalMasuk,
        pengeluaran: totalKeluar,
        saldo: Number(totalMasuk) - Number(totalKeluar),
        perSumber: {
          KAS: perSumber.KAS,
          BANK: perSumber.BANK,
          TABUNGAN: perSumber.TABUNGAN,
        },
      },
    });
  } catch (e) {
    if (e instanceof ZodError) return zodErrorResponse(e);
    return errorResponse(e instanceof Error ? e.message : "Gagal ambil keuangan", 500);
  }
}

// POST /api/keuangan - wajib login (SUPER_ADMIN / ADMIN)
export async function POST(req: NextRequest) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN"]);
  if (auth instanceof Response) return auth;
  const adminId = auth.userId;

  try {
    const body = await req.json();
    const parsed = createTransaksiKasSchema.parse(body);

    const tanggalTransaksi = parsed.tanggal ?? new Date();
    // No transaksi: pakai kiriman form, atau auto-generate yang unik
    const noTransaksi =
      parsed.noTransaksi?.trim() ||
      (await generateNoTransaksi(parsed.tipe as "PEMASUKAN" | "PENGELUARAN" | "TRANSFER", tanggalTransaksi));

    const transaksi = await prisma.$transaction(async (tx) => {
      // Logika berdasarkan tipe transaksi
      let resolvedKodeAkun: string | null = null;
      let resolvedSumberDanaTujuan: "KAS" | "BANK" | "TABUNGAN" | null = null;

      if (parsed.tipe === "TRANSFER") {
        // Untuk TRANSFER: sumberDanaTujuan wajib diisi dan beda dari sumberDana
        // kodeAkun = null (transfer bukan pemasukan/pengeluaran COA).
        // Transfer dicatat sebagai SATU baris: saldo asal berkurang, tujuan bertambah.
        resolvedKodeAkun = null;
        resolvedSumberDanaTujuan = parsed.sumberDanaTujuan ?? null;
      } else {
        // Untuk PEMASUKAN/PENGELUARAN: tentukan kode akun dari kategori.
        // Database dulu (tahan penomoran ulang COA), lalu data statis agar
        // akun baru dari Daftar Akun langsung tersimpan kodenya (tidak null).
        resolvedKodeAkun =
          (await getKodeAkunByNamaFromDB(parsed.kategori, parsed.tipe)) ??
          kodeAkunByNama(parsed.tipe, parsed.kategori);
      }

      const created = await tx.transaksiKas.create({
        data: {
          tipe: parsed.tipe,
          kategori: parsed.kategori,
          kodeAkun: resolvedKodeAkun,
          sumberDana: parsed.sumberDana ?? "KAS",
          // Tambahkan sumberDanaTujuan untuk TRANSFER
          ...(parsed.tipe === "TRANSFER" && resolvedSumberDanaTujuan
            ? { sumberDanaTujuan: resolvedSumberDanaTujuan }
            : {}),
          jumlah: parsed.jumlah,
          keterangan: parsed.keterangan ?? null,
          tanggal: tanggalTransaksi,
          noTransaksi,
          pihak: parsed.pihak?.trim() || null,
          tag: parsed.tag?.trim() || null,
          deskripsi: parsed.deskripsi?.trim() || null,
          adminId: adminId!,
        },
        include: { admin: { select: { id: true, nama: true } }, _count: { select: { bukti: true } } },
      });

      if (parsed.bukti && parsed.bukti.length > 0) {
        await tx.buktiTransaksi.createMany({
          data: parsed.bukti.map((b) => ({
            transaksiId: created.id,
            fileName: b.fileName,
            fileUrl: b.fileUrl,
            fileType: b.fileType ?? "application/octet-stream",
            fileSize: b.fileSize ?? 0,
          })),
        });
      }

      return created;
    });

    return successResponse(transaksi, "Transaksi berhasil ditambahkan", 201);
  } catch (e) {
    if (e instanceof ZodError) return zodErrorResponse(e);
    return errorResponse(e instanceof Error ? e.message : "Gagal tambah transaksi", 500);
  }
}
