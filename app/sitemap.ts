import type { MetadataRoute } from "next";
import { COMPANY } from "@/lib/company";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const STATIC_ROUTES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/tentang", priority: 0.8, changeFrequency: "monthly" },
  { path: "/visi", priority: 0.7, changeFrequency: "monthly" },
  { path: "/manajemen", priority: 0.7, changeFrequency: "monthly" },
  { path: "/legalitas", priority: 0.7, changeFrequency: "monthly" },
  { path: "/bibit", priority: 0.9, changeFrequency: "daily" },
  { path: "/scan", priority: 0.8, changeFrequency: "monthly" },
  { path: "/kontak", priority: 0.8, changeFrequency: "monthly" },
  { path: "/karir", priority: 0.7, changeFrequency: "weekly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = COMPANY.siteUrl;
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((r) => ({
    url: `${base}${r.path === "/" ? "/" : r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  try {
    const bibit = await prisma.persediaanBarang.findMany({
      where: { kategori: "Bibit/Benih" },
      select: { id: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    return [
      ...staticEntries,
      ...bibit.map((b) => ({
        url: `${base}/bibit/${encodeURIComponent(b.id)}`,
        lastModified: b.createdAt ?? now,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
    ];
  } catch (e) {
    console.error("[Sitemap] Gagal memuat daftar bibit:", e);
    return staticEntries;
  }
}
