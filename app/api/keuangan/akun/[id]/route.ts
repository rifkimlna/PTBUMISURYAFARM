import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuthAndRole, getSessionFromRequest } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { successResponse, errorResponse, zodErrorResponse } from "@/lib/api-response";

const updateUserSchema = z.object({
  nama: z.string().min(2).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN_PERTANIAN", "ADMIN", "PETUGAS_LAPANGAN"]).optional(),
});

// GET /api/keuangan/akun/[id] - get single user (ADMIN, SUPER_ADMIN)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN"]);
  if (auth instanceof Response) return auth;

  try {
    const { id } = await params;
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, nama: true, email: true, role: true, createdAt: true, updatedAt: true },
    });
    if (!user) return errorResponse("Akun tidak ditemukan", 404);
    return successResponse(user);
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Gagal memuat akun", 500);
  }
}

// PATCH /api/keuangan/akun/[id] - update user (SUPER_ADMIN only)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN"]);
  if (auth instanceof Response) return auth;

  try {
    const { id } = await params;
    const body = await req.json();
    const data = updateUserSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return errorResponse("Akun tidak ditemukan", 404);

    // Check email uniqueness if being updated
    if (data.email && data.email !== existing.email) {
      const emailExists = await prisma.user.findUnique({ where: { email: data.email } });
      if (emailExists) return errorResponse("Email sudah digunakan", 409);
    }

    const updateData: Record<string, unknown> = {};
    if (data.nama) updateData.nama = data.nama;
    if (data.email) updateData.email = data.email;
    if (data.role) updateData.role = data.role;
    if (data.password) {
      updateData.password = await hashPassword(data.password);
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, nama: true, email: true, role: true, createdAt: true, updatedAt: true },
    });

    return successResponse(user, "Akun berhasil diperbarui");
  } catch (e) {
    if (e instanceof ZodError) return zodErrorResponse(e);
    return errorResponse(e instanceof Error ? e.message : "Gagal memperbarui akun", 500);
  }
}

// DELETE /api/keuangan/akun/[id] - delete user (SUPER_ADMIN only)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN"]);
  if (auth instanceof Response) return auth;

  try {
    const { id } = await params;

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return errorResponse("Akun tidak ditemukan", 404);

    // Prevent deleting self
    const session = await getSessionFromRequest(req);
    if (session && session.userId === id) {
      return errorResponse("Tidak bisa menghapus akun sendiri", 400);
    }

    await prisma.user.delete({ where: { id } });
    return successResponse(null, "Akun berhasil dihapus");
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Gagal menghapus akun", 500);
  }
}