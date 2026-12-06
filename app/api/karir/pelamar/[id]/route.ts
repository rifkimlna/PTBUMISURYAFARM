import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuthAndRole } from "@/lib/auth";
import { deleteCvFile } from "@/lib/storage";
import { successResponse, errorResponse, zodErrorResponse } from "@/lib/api-response";
import { generateKodeKaryawan } from "@/lib/kontak-sync";

const patchSchema = z.object({
  status: z.enum(["BARU", "SELEKSI", "INTERVIEW", "DITERIMA", "DITOLAK"]),
});

// PATCH /api/karir/pelamar/[id] - ubah status pelamar (SUPER_ADMIN)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN"]);
  if (auth instanceof Response) return auth;

  try {
    const { id } = await params;
    const { status } = patchSchema.parse(await req.json());

    const pelamar = await prisma.pelamar.findUnique({
      where: { id },
      include: { lowongan: { select: { judul: true, divisi: true, tipe: true } } },
    });
    if (!pelamar) return errorResponse("Pelamar tidak ditemukan", 404);

    const item = await prisma.pelamar.update({ where: { id }, data: { status } });

    // Integrasi magang -> Kontak: saat pelamar MAGANG diterima, buat Kontak
    // tipe KARYAWAN agar data karyawan tersedia di master Kontak (idempoten).
    if (status === "DITERIMA" && pelamar.tipe === "MAGANG") {
      try {
        const existing = await prisma.kontak.findFirst({
          where: {
            tipe: "KARYAWAN",
            OR: [
              { email: pelamar.email },
              { nama: { equals: pelamar.nama.trim() } },
            ],
          },
          select: { id: true },
        });
        if (!existing) {
          const kode = await generateKodeKaryawan(prisma);
          await prisma.kontak.create({
            data: {
              nama: pelamar.nama.trim(),
              tipe: "KARYAWAN",
              email: pelamar.email?.trim() || null,
              noHp: pelamar.wa?.trim() || null,
              catatan: `Magang diterima dari lowongan: ${pelamar.lowongan.judul} (${pelamar.lowongan.divisi}). CV: ${pelamar.cvUrl}`,
              kodeKaryawan: kode,
              jabatan: `Magang - ${pelamar.lowongan.divisi}`,
              lokasiKerja: pelamar.lowongan.judul,
              tanggalMasuk: new Date(),
              statusKerja: "TIDAK_TETAP",
            },
          });
        }
      } catch (e) {
        console.error("[karir/pelamar] gagal buat Kontak magang:", e);
      }
    }

    return successResponse(item, "Status pelamar diperbarui");
  } catch (e) {
    if (e instanceof ZodError) return zodErrorResponse(e);
    return errorResponse(e instanceof Error ? e.message : "Gagal memperbarui status", 500);
  }
}

// DELETE /api/karir/pelamar/[id] - hapus pelamar (SUPER_ADMIN)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN"]);
  if (auth instanceof Response) return auth;

  try {
    const { id } = await params;
    const pelamar = await prisma.pelamar.findUnique({
      where: { id },
      select: { id: true, cvUrl: true },
    });
    if (!pelamar) return errorResponse("Pelamar tidak ditemukan", 404);

    await prisma.pelamar.delete({ where: { id } });
    await deleteCvFile(pelamar.cvUrl);
    return successResponse(null, "Pelamar dihapus");
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Gagal menghapus pelamar", 500);
  }
}
