import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { uploadFotoLapangan } from "@/lib/storage";
import { successResponse, errorResponse } from "@/lib/api-response";

// POST /api/upload - upload foto lapangan (wajib login)
export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth instanceof Response) return auth;

  try {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return errorResponse("Body harus multipart/form-data dengan field 'file'", 400);
    }
    const file = formData.get("file") as File | null;
    const rawFolder = (formData.get("folder") as string) || "umum";
    const folder = rawFolder.replace(/[^a-zA-Z0-9/_-]/g, "").replace(/\.\./g, "").slice(0, 80) || "umum";

    if (!file || !(file instanceof File) || file.size === 0) {
      return errorResponse("File tidak ditemukan - field 'file' wajib", 400);
    }

    const result = await uploadFotoLapangan(file, { folder });

    return successResponse(result, "Upload berhasil", 201);
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Gagal upload", 500);
  }
}
