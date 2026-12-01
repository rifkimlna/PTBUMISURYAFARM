import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthAndRole } from "@/lib/auth";
import { baseDokumenBeliSchema } from "@/lib/validations/pembelianValidation";
import { hitungJumlahBarisBeli } from "@/lib/pembelian-server";
import { deleteBuktiFile } from "@/lib/storage";
import { successResponse, errorResponse, zodErrorResponse } from "@/lib/api-response";
import { referensiSelect, referensiSync } from "@/lib/referensi";
import { z, ZodError } from "zod";

type Params = { params: Promise<{ id: string }> };

const editDokumenBeliSchema = baseDokumenBeliSchema
  .omit({ tipe: true, supplierId: true })
  .extend({ hapusLampiranIds: z.array(z.string().max(50)).max(20).default([]) });

// GET /api/pembelian/dokumen/[id] - detail untuk popup + form edit + halaman detail
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN_KEUANGAN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;

  const dokumen = await prisma.dokumenPembelian.findUnique({
    where: { id },
    include: {
      supplier: true,
      items: { orderBy: { id: "asc" } },
      lampiran: { orderBy: { createdAt: "asc" } },
      referensi: referensiSelect,
      pengiriman: {
        orderBy: { createdAt: "desc" },
        select: { id: true, noPengiriman: true, tanggalPengiriman: true, createdAt: true },
      },
    },
  });
  if (!dokumen) return errorResponse("Dokumen tidak ditemukan", 404);
  const referensiIds = dokumen.referensi.map((r) => r.refId);

  const [sumber, turunan] = await Promise.all([
    referensiIds.length > 0
      ? prisma.dokumenPembelian.findMany({
          where: { id: { in: referensiIds } },
          select: { id: true, tipe: true, noDokumen: true, tanggal: true, total: true, status: true },
        })
      : Promise.resolve([]),
    prisma.dokumenPembelian.findMany({
      where: { referensi: { some: { refId: dokumen.id } } },
      select: { id: true, tipe: true, noDokumen: true, tanggal: true, total: true, status: true },
      orderBy: { tanggal: "desc" },
    }),
  ]);

  // Faktur yang merujuk dokumen ini (rantai ke utang).
  const fakturTerkait = await prisma.fakturPembelian.findMany({
    where: { referensi: { some: { refId: dokumen.id } } },
    select: { id: true, noFaktur: true, tanggal: true, total: true },
    orderBy: { tanggal: "desc" },
  });

  // Tukar Faktur merujuk Tagihan HUTANG (bukan dokumen) — sertakan rinciannya.
  const rujukanHutang =
    dokumen.tipe === "TUKAR_FAKTUR" && referensiIds.length > 0
      ? await prisma.tagihan.findMany({
          where: { id: { in: referensiIds } },
          select: {
            id: true,
            pihak: true,
            jumlah: true,
            sisa: true,
            status: true,
            jatuhTempo: true,
            fakturPembelian: { select: { noFaktur: true } },
          },
          orderBy: { jatuhTempo: "asc" },
        })
      : [];

  const totalRujukan = rujukanHutang.reduce((s, r) => s + Number(r.sisa), 0);

  return successResponse({
    ...dokumen,
    referensiIds,
    subtotal: dokumen.tipe === "TUKAR_FAKTUR" ? Math.round(totalRujukan * 100) / 100 : Number(dokumen.subtotal),
    total: dokumen.tipe === "TUKAR_FAKTUR" ? Math.round(totalRujukan * 100) / 100 : Number(dokumen.total),
    rujukanHutang: rujukanHutang.map((r) => ({
      ...r,
      jumlah: Number(r.jumlah),
      sisa: Number(r.sisa),
    })),
    items: dokumen.items.map((it) => ({
      ...it,
      kuantitas: Number(it.kuantitas),
      harga: Number(it.harga),
      diskonPersen: Number(it.diskonPersen),
      jumlah: Number(it.jumlah),
    })),
    sumber: sumber.map((s) => ({ ...s, total: Number(s.total) })),
    turunan: turunan.map((t) => ({ ...t, total: Number(t.total) })),
    faktur: fakturTerkait.map((f) => ({ ...f, total: Number(f.total) })),
  });
}

// PUT /api/pembelian/dokumen/[id] - ubah dokumen (tanpa efek keuangan)
export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN_KEUANGAN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = editDokumenBeliSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const dokumen = await tx.dokumenPembelian.findUnique({ where: { id } });
      if (!dokumen) throw new Error("Dokumen tidak ditemukan");
      let totalRujukan = 0;
      if (dokumen.tipe === "TUKAR_FAKTUR") {
        if (!parsed.syaratPembayaran?.trim()) throw new Error("Syarat pembayaran wajib dipilih");
        if (parsed.referensiIds.length === 0) throw new Error("Pilih minimal 1 faktur pembelian");
        const rujukan = await tx.tagihan.findMany({
          where: { id: { in: parsed.referensiIds } },
          select: { id: true, tipe: true, status: true, sisa: true },
        });
        if (rujukan.length !== parsed.referensiIds.length) throw new Error("Sebagian faktur rujukan tidak ditemukan");
        if (rujukan.some((r) => r.tipe !== "HUTANG" || r.status === "LUNAS")) {
          throw new Error("Rujukan harus berupa utang yang belum lunas");
        }
        totalRujukan = rujukan.reduce((s, r) => s + Number(r.sisa), 0);
      } else if (parsed.items.length === 0) {
        throw new Error("Tambahkan minimal 1 baris produk");
      }

      const items = parsed.items.map((it) => ({
        produkId: it.produkId?.trim() || null,
        deskripsi: it.deskripsi.trim(),
        kuantitas: it.kuantitas,
        unit: it.unit.trim(),
        harga: it.harga,
        diskonPersen: it.diskonPersen ?? 0,
        kodeAkun: it.kodeAkun?.trim() || null,
        jumlah: hitungJumlahBarisBeli(it.kuantitas, it.harga, it.diskonPersen ?? 0),
      }));
      const newTotal =
        dokumen.tipe === "TUKAR_FAKTUR"
          ? Math.round(totalRujukan * 100) / 100
          : Math.round(items.reduce((s, it) => s + it.jumlah, 0) * 100) / 100;

      let hapusUrls: string[] = [];
      if (parsed.hapusLampiranIds.length > 0) {
        const hapus = await tx.dokumenPembelianLampiran.findMany({
          where: { id: { in: parsed.hapusLampiranIds }, dokumenId: id },
          select: { id: true, fileUrl: true },
        });
        hapusUrls = hapus.map((h) => h.fileUrl);
        await tx.dokumenPembelianLampiran.deleteMany({
          where: { id: { in: hapus.map((h) => h.id) } },
        });
      }

      const updated = await tx.dokumenPembelian.update({
        where: { id },
        data: {
          departemen: parsed.departemen?.trim() || null,
          email: parsed.email?.trim() || null,
          alamat: parsed.alamat?.trim() || null,
          tanggal: parsed.tanggal ?? dokumen.tanggal,
          jatuhTempo: parsed.jatuhTempo ?? null,
          noRefSupplier: parsed.noRefSupplier?.trim() || null,
          syaratPembayaran: parsed.syaratPembayaran?.trim() || null,
          gudang: parsed.gudang?.trim() || null,
          pesan: parsed.pesan?.trim() || null,
          memo: parsed.memo?.trim() || null,
          subtotal: newTotal,
          total: newTotal,
          referensi: referensiSync(parsed.referensiIds),
          items: {
            deleteMany: {},
            create: items.map((it) => ({
              produkId: it.produkId,
              deskripsi: it.deskripsi,
              kuantitas: it.kuantitas,
              unit: it.unit,
              harga: it.harga,
              diskonPersen: it.diskonPersen,
              kodeAkun: it.kodeAkun,
              jumlah: it.jumlah,
            })),
          },
          ...(parsed.lampiran && parsed.lampiran.length > 0
            ? {
                lampiran: {
                  create: parsed.lampiran.map((l) => ({
                    fileName: l.fileName,
                    fileUrl: l.fileUrl,
                    fileType: l.fileType ?? "application/octet-stream",
                    fileSize: l.fileSize ?? 0,
                  })),
                },
              }
            : {}),
        },
        include: { _count: { select: { items: true, lampiran: true } } },
      });

      return { updated, hapusUrls };
    });

    for (const url of result.hapusUrls) {
      await deleteBuktiFile(url);
    }

    return successResponse(result.updated, "Dokumen berhasil diubah");
  } catch (e) {
    if (e instanceof ZodError) return zodErrorResponse(e);
    return errorResponse(e instanceof Error ? e.message : "Gagal ubah dokumen", 400);
  }
}

// DELETE /api/pembelian/dokumen/[id] - hapus dokumen (tanpa efek keuangan)
export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN_KEUANGAN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;

  const dokumen = await prisma.dokumenPembelian.findUnique({
    where: { id },
    select: { id: true, tipe: true, referensi: referensiSelect },
  });
  if (!dokumen) return errorResponse("Dokumen tidak ditemukan", 404);
  const referensiIds = dokumen.referensi.map((r) => r.refId);

  // Jangan hapus bila sudah ada turunan / faktur / pengiriman yang merujuknya.
  const [turunanCount, fakturCount, kirimCount] = await Promise.all([
    prisma.dokumenPembelian.count({ where: { referensi: { some: { refId: id } } } }),
    prisma.fakturPembelian.count({ where: { referensi: { some: { refId: id } } } }),
    dokumen.tipe === "PESANAN" ? prisma.pengirimanPembelian.count({ where: { pesananId: id } }) : Promise.resolve(0),
  ]);
  if (turunanCount > 0 || fakturCount > 0 || kirimCount > 0) {
    return errorResponse("Dokumen tidak bisa dihapus karena sudah ada turunan/faktur/pengiriman", 400);
  }

  const lampiran = await prisma.dokumenPembelianLampiran.findMany({
    where: { dokumenId: id },
    select: { fileUrl: true },
  });

  await prisma.dokumenPembelian.delete({ where: { id } });

  for (const l of lampiran) {
    await deleteBuktiFile(l.fileUrl);
  }

  // Kembalikan dokumen asal ke Belum Ditagih bila sudah yatim.
  if (referensiIds.length > 0) {
    const asal = await prisma.dokumenPembelian.findMany({
      where: { id: { in: referensiIds } },
      select: { id: true, tipe: true },
    });
    for (const a of asal) {
      const [masihDirujuk, fakturMerujuk, sisaKirim] = await Promise.all([
        prisma.dokumenPembelian.count({ where: { referensi: { some: { refId: a.id } } } }),
        prisma.fakturPembelian.count({ where: { referensi: { some: { refId: a.id } } } }),
        a.tipe === "PESANAN" ? prisma.pengirimanPembelian.count({ where: { pesananId: a.id } }) : Promise.resolve(1),
      ]);
      if (masihDirujuk === 0 && fakturMerujuk === 0 && sisaKirim === 0) {
        await prisma.dokumenPembelian.updateMany({
          where: { id: a.id },
          data: { status: "BELUM_DITAGIH" },
        });
      }
    }
  }

  return successResponse(null, "Dokumen berhasil dihapus");
}
