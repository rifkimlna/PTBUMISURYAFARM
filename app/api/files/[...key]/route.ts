import { NextRequest, NextResponse } from "next/server";
import { requireAuthAndRole, type Role } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { downloadPrivateFile } from "@/lib/storage";

type Params = { params: Promise<{ key: string[] }> };

const FOLDER_ROLES: Record<string, Role[]> = {
  "bukti-transaksi": ["SUPER_ADMIN", "ADMIN_KEUANGAN"],
  cv: ["SUPER_ADMIN", "ADMIN_PERTANIAN"],
};

// GET /api/files/<folder>/<file> - akses file privat dengan token + role.
export async function GET(req: NextRequest, { params }: Params) {
  const { key } = await params;
  const [folder, ...rest] = key;
  const roles = folder ? FOLDER_ROLES[folder] : undefined;
  if (!roles || rest.length === 0) return errorResponse("File tidak ditemukan", 404);

  const auth = await requireAuthAndRole(req, roles);
  if (auth instanceof Response) return auth;

  const name = rest.join("/");
  if (!name || name.includes("..") || name.includes("\\")) {
    return errorResponse("Path file tidak valid", 400);
  }

  const file = await downloadPrivateFile(`${folder}/${name}`);
  if (!file) return errorResponse("File tidak ditemukan di storage", 404);

  const filename = name.split("/").pop() || "file";
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  const disposition = req.nextUrl.searchParams.get("download") === "1" ? "attachment" : "inline";

  return new NextResponse(Buffer.from(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Content-Length": String(file.data.byteLength),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
