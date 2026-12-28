import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuthAndRole } from "@/lib/auth";
import { successResponse, errorResponse, zodErrorResponse } from "@/lib/api-response";

type Params = { params: Promise<{ id: string }> };

const keputusanSchema = z.object({
  keputusan: z.enum(["SETUJUI", "TOLAK"], { message: "Keputusan tidak valid" }),
});

// PATCH /api/keuangan/biaya/[id]/persetujuan
// Hanya SUPER_ADMIN. Keputusan bersifat informatif dan tidak mengubah jurnal,
// kas/bank, tagihan, atau total laporan.
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN"]);
  if (auth instanceof Response) return auth;
  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = keputusanSchema.parse(body);

    const existing = await prisma.biaya.findUnique({
      where: { id },
      select: { id: true, butuhPersetujuan: true, statusPersetujuan: true },
    });
    if (!existing) return errorResponse("Biaya tidak ditemukan", 404);
    if (!existing.butuhPersetujuan) {
      return errorResponse("Biaya ini tidak membutuhkan persetujuan", 400);
    }
    if (existing.statusPersetujuan !== "MENUNGGU") {
      return errorResponse("Persetujuan biaya ini sudah diputuskan", 409);
    }

    const statusPersetujuan = parsed.keputusan === "SETUJUI" ? "DISETUJUI" : "DITOLAK";
    const updated = await prisma.biaya.update({
      where: { id },
      data: {
        statusPersetujuan,
        diputuskanPada: new Date(),
        diputuskanOlehId: auth.userId,
      },
      include: {
        diputuskanOleh: { select: { id: true, nama: true } },
      },
    });

    return successResponse(
      updated,
      statusPersetujuan === "DISETUJUI" ? "Biaya disetujui" : "Biaya ditolak"
    );
  } catch (e) {
    if (e instanceof z.ZodError) return zodErrorResponse(e);
    return errorResponse(e instanceof Error ? e.message : "Gagal memproses persetujuan biaya", 400);
  }
}
