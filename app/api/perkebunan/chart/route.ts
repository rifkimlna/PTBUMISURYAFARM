import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

const querySchema = z.object({
  type: z.enum(["status", "blok", "varietas", "trend"]).default("status"),
  periode: z.enum(["7-hari", "bulan-ini", "6-bulan", "1-tahun"]).default("6-bulan"),
});

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function formatDayKey(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
function formatMonthKey(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${d.getFullYear()}-${m}`;
}

// GET /api/perkebunan/chart?type=status|blok|varietas|trend&periode=6-bulan
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = querySchema.safeParse({
      type: searchParams.get("type") ?? "status",
      periode: searchParams.get("periode") ?? "6-bulan",
    });
    if (!parsed.success) return errorResponse("Query tidak valid", 400);
    const { type, periode } = parsed.data;

    // Status donut - count per status
    if (type === "status") {
      const groups = await prisma.pohon.groupBy({
        by: ["status"],
        _count: { status: true },
      });
      const total = groups.reduce((s, g) => s + g._count.status, 0);
      const items = groups.map((g) => ({
        key: g.status,
        label: g.status,
        value: g._count.status,
        total,
      }));
      // Ensure all 4 status appear even if 0
      const allStatus = ["SEHAT", "PERLU_PERHATIAN", "SAKIT", "MATI"] as const;
      for (const s of allStatus) {
        if (!items.find((i) => i.key === s)) items.push({ key: s, label: s, value: 0, total });
      }
      return successResponse({ type, items });
    }

    // Blok bar - sum Panen.jumlahKg per lokasiBlok (sumber tunggal: tabel Panen)
    if (type === "blok") {
      const rows = await prisma.$queryRaw<
        { blok: string; kg: string | number; pohon: bigint | number; n: bigint | number }[]
      >`
        SELECT p.\`lokasiBlok\` AS blok,
               COALESCE(SUM(pn.\`jumlahKg\`), 0) AS kg,
               COUNT(DISTINCT pn.\`pohonId\`) AS pohon,
               COUNT(pn.id) AS n
        FROM panen pn JOIN pohon p ON p.id = pn.\`pohonId\`
        GROUP BY p.\`lokasiBlok\` ORDER BY kg DESC`;
      const items = rows
        .map((r) => ({
          key: r.blok,
          label: r.blok,
          value: Number(r.kg ?? 0),
          count: Number(r.pohon ?? 0),
        }))
        .sort((a, b) => b.value - a.value);
      return successResponse({ type, items });
    }

    // Varietas bar - sum Panen.jumlahKg per varietas (sumber tunggal: tabel Panen)
    if (type === "varietas") {
      const rows = await prisma.$queryRaw<
        {
          varietas: string | null;
          kg: string | number;
          pohon: bigint | number;
          n: bigint | number;
        }[]
      >`
        SELECT COALESCE(p.varietas, 'Tidak Diketahui') AS varietas,
               COALESCE(SUM(pn.\`jumlahKg\`), 0) AS kg,
               COUNT(DISTINCT pn.\`pohonId\`) AS pohon,
               COUNT(pn.id) AS n
        FROM panen pn JOIN pohon p ON p.id = pn.\`pohonId\`
        GROUP BY p.varietas ORDER BY kg DESC`;
      const items = rows
        .map((r) => ({
          key: r.varietas ?? "Tidak Diketahui",
          label: r.varietas ?? "Tidak Diketahui",
          value: Number(r.kg ?? 0),
          count: Number(r.pohon ?? 0),
        }))
        .sort((a, b) => b.value - a.value);
      return successResponse({ type: "varietas", items });
    }

    // Trend - sum Panen.jumlahKg per periode (sumber tunggal: tabel Panen, tanpa fallback Pohon)
    const now = startOfDay(new Date());
    const latestPanen = await prisma.panen.findFirst({ orderBy: { tanggalPanen: "desc" }, select: { tanggalPanen: true } });
    const refDate = latestPanen ? startOfDay(latestPanen.tanggalPanen) : now;
    const today = refDate > now ? refDate : now;

    const buckets: string[] = [];
    let bucketKey: (d: Date) => string = formatMonthKey;
    let granularity: "hari" | "bulan" = "bulan";

    switch (periode) {
      case "7-hari": {
        for (let i = 6; i >= 0; i--) {
          const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
          buckets.push(formatDayKey(d));
        }
        bucketKey = formatDayKey;
        granularity = "hari";
        break;
      }
      case "bulan-ini": {
        const y = today.getFullYear();
        const m = today.getMonth();
        const dim = new Date(y, m + 1, 0).getDate();
        for (let day = 1; day <= dim; day++) buckets.push(formatDayKey(new Date(y, m, day)));
        bucketKey = formatDayKey;
        granularity = "hari";
        break;
      }
      case "6-bulan": {
        for (let i = 5; i >= 0; i--) buckets.push(formatMonthKey(new Date(today.getFullYear(), today.getMonth() - i, 1)));
        bucketKey = formatMonthKey;
        granularity = "bulan";
        break;
      }
      case "1-tahun": {
        for (let i = 11; i >= 0; i--) buckets.push(formatMonthKey(new Date(today.getFullYear(), today.getMonth() - i, 1)));
        bucketKey = formatMonthKey;
        granularity = "bulan";
        break;
      }
    }

    const lastKey = buckets[buckets.length - 1];
    const start =
      buckets[0].length === 10
        ? startOfDay(new Date(buckets[0] + "T00:00:00"))
        : new Date(Number(buckets[0].slice(0, 4)), Number(buckets[0].slice(5, 7)) - 1, 1);
    const end =
      lastKey.length === 10
        ? (() => {
            const d = new Date(lastKey + "T00:00:00");
            d.setHours(23, 59, 59, 999);
            return d;
          })()
        : new Date(Number(lastKey.slice(0, 4)), Number(lastKey.slice(5, 7)), 0, 23, 59, 59, 999);

    // Hanya dari tabel Panen — jika kosong, buckets tetap 0 agar frontend tampil empty-state
    const panenRows = await prisma.panen.findMany({
      where: { tanggalPanen: { gte: start, lte: end } },
      select: { jumlahKg: true, tanggalPanen: true },
    });

    const map = new Map<string, { key: string; value: number; count: number }>();
    for (const k of buckets) map.set(k, { key: k, value: 0, count: 0 });

    for (const r of panenRows) {
      const key = bucketKey(r.tanggalPanen);
      const item = map.get(key);
      if (!item) continue;
      item.value += Number(r.jumlahKg);
      item.count += 1;
    }

    const items = buckets.map((k) => map.get(k)!);
    return successResponse({ type, periode, granularity, items });
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Gagal ambil chart perkebunan", 500);
  }
}
