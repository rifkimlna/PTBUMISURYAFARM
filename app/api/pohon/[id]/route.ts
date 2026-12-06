import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuthAndRole } from "@/lib/auth";
import { updatePohonSchema } from "@/lib/validations/pohonValidation";
import { successResponse, errorResponse, zodErrorResponse } from "@/lib/api-response";
import { ZodError } from "zod";
import type { Prisma } from "@/generated/prisma/client";

type Params = { params: Promise<{ id: string }> };

// GET /api/pohon/[id] - petugas boleh lihat untuk scan
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN_PERTANIAN", "PETUGAS_LAPANGAN"]);
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const pohon = await prisma.pohon.findUnique({
    where: { id },
    include: { riwayat: { orderBy: { tanggalCek: "desc" }, take: 10, include: { petugas: { select: { id: true, nama: true, email: true } } } } },
  });
  if (!pohon) return errorResponse("Pohon tidak ditemukan", 404);
  return successResponse(pohon);
}

// PUT /api/pohon/[id]
export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN_PERTANIAN"]);
  if (auth instanceof Response) return auth;

  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = updatePohonSchema.parse(body);

    const exists = await prisma.pohon.findUnique({ where: { id } });
    if (!exists) return errorResponse("Pohon tidak ditemukan", 404);

    // Normalize empty strings to null for nullable fields, and Decimal handling
    const data: Prisma.PohonUpdateInput = { ...parsed };
    for (const k of ["namaPohon", "koordinat", "pemupukan", "pengobatan"] as const) {
      if (data[k] === "") data[k] = null;
    }
    if (parsed.tinggiM !== undefined || parsed.lingkarBatangCm !== undefined || parsed.phTanah !== undefined) {
      data.diukurPada = new Date();
    }
    // Parse koordinat text into numeric lat/lng
    if (data.koordinat && typeof data.koordinat === "string") {
      const parts = data.koordinat.split(",").map((s: string) => parseFloat(s.trim()));
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        data.latitude = parts[0];
        data.longitude = parts[1];
      }
    }
    if ((data.hasilPanen as unknown) === "" || data.hasilPanen === undefined) {
      if ((data.hasilPanen as unknown) === "") data.hasilPanen = null;
    }

    const updated = await prisma.pohon.update({
      where: { id },
      data,
    });

    // Koreksi panen (admin): ubah baris Panen TERAKHIR, jangan tambah baris baru.
    // - nilai > 0 + ada history -> UPDATE baris terakhir
    // - nilai > 0 + belum ada history -> CREATE satu baris (bukan duplikat)
    // - nilai null/0 -> hanya snapshot dikosongkan, history dipertahankan
    //   (hapus entri yang salah via menu Panen)
    if (parsed.hasilPanen !== undefined) {
      try {
        const val = parsed.hasilPanen;
        if (val !== null && Number(val) > 0) {
          const latest = await prisma.panen.findFirst({
            where: { pohonId: id },
            orderBy: { tanggalPanen: "desc" },
          });
          if (latest) {
            await prisma.panen.update({
              where: { id: latest.id },
              data: { jumlahKg: Number(val) },
            });
          } else {
            await prisma.panen.create({
              data: {
                pohonId: id,
                jumlahKg: Number(val),
                petugasId: auth.userId ?? null,
                catatan: "Koreksi admin via edit pohon",
              },
            });
          }
        }
      } catch (e) {
        console.error("[Panen koreksi]", e);
        // don't fail main update
      }
    }

    return successResponse(updated, "Pohon berhasil diupdate");
  } catch (e) {
    if (e instanceof ZodError) return zodErrorResponse(e);
    return errorResponse(e instanceof Error ? e.message : "Gagal update", 500);
  }
}

// DELETE /api/pohon/[id] - SUPER_ADMIN & ADMIN_PERTANIAN
export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN_PERTANIAN"]);
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const exists = await prisma.pohon.findUnique({ where: { id } });
  if (!exists) return errorResponse("Pohon tidak ditemukan", 404);

  // hapus file foto lokal/cloud bila ada (best-effort)
  try {
    const url = exists.fotoGeotagUrl;
    if (url) {
      const { deleteFotoLapangan } = await import("@/lib/storage");
      await deleteFotoLapangan(url);
    }
  } catch {}

  await prisma.pohon.delete({ where: { id } });
  return successResponse(null, "Pohon berhasil dihapus");
}
