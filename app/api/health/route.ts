import { prisma, isDbConnectionError, dbUnreachableMessage } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    // Respons publik dibuat minimal: cukup status, tanpa jumlah data internal.
    return successResponse({ status: "connected" }, "Health OK");
  } catch (e) {
    if (isDbConnectionError(e)) {
      return errorResponse(dbUnreachableMessage(), 503);
    }
    console.error("[health] diagnosis gagal:", e);
    return errorResponse("Health check failed", 500);
  }
}
