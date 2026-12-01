import { NextRequest, NextResponse } from "next/server";
import { readPublicFile } from "@/lib/storage";

type Params = { params: Promise<{ path: string[] }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { path: segments } = await params;
  const file = await readPublicFile(segments);
  if (!file) return new NextResponse("Not found", { status: 404 });

  const filename = segments[segments.length - 1] || "file";

  return new NextResponse(Buffer.from(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(file.data.byteLength),
      "Content-Disposition": `inline; filename="${filename.replace(/["\\]/g, "_")}"`,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
