import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuthAndRole, getSessionFromRequest } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { successResponse, errorResponse, zodErrorResponse } from "@/lib/api-response";

const userSchema = z.object({
  nama: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN_PERTANIAN", "ADMIN", "PETUGAS_LAPANGAN"]),
});

const updateUserSchema = userSchema.partial();

// GET /api/keuangan/akun - list users (ADMIN, SUPER_ADMIN)
export async function GET(req: NextRequest) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN", "ADMIN"]);
  if (auth instanceof Response) return auth;

  try {
    const { searchParams } = new URL(req.url);
    const where: Record<string, unknown> = {};
    const q = searchParams.get("q");
    const role = searchParams.get("role");
    if (q) {
      where.OR = [
        { nama: { contains: q } },
        { email: { contains: q } },
      ];
    }
    if (role && ["SUPER_ADMIN", "ADMIN_PERTANIAN", "ADMIN", "PETUGAS_LAPANGAN"].includes(role)) {
      where.role = role;
    }

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return successResponse(users);
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Gagal memuat daftar akun", 500);
  }
}

// POST /api/keuangan/akun - create user (SUPER_ADMIN only)
export async function POST(req: NextRequest) {
  const auth = await requireAuthAndRole(req, ["SUPER_ADMIN"]);
  if (auth instanceof Response) return auth;

  try {
    const body = await req.json();
    const data = userSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return errorResponse("Email sudah terdaftar", 409);
    }

    const hashed = await hashPassword(data.password || "password123");

    const user = await prisma.user.create({
      data: {
        nama: data.nama,
        email: data.email,
        password: hashed,
        role: data.role,
      },
      select: { id: true, nama: true, email: true, role: true, createdAt: true },
    });

    return successResponse(user, "Akun berhasil dibuat", 201);
  } catch (e) {
    if (e instanceof ZodError) return zodErrorResponse(e);
    return errorResponse(e instanceof Error ? e.message : "Gagal membuat akun", 500);
  }
}