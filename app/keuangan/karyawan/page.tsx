export const dynamic = "force-dynamic";

import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { KaryawanContent } from "@/components/admin/karyawan-content";

export default async function KaryawanPage() {
  const [karyawanRaw, pelamarMagangRaw] = await Promise.all([
    prisma.kontak.findMany({
      where: { tipe: "KARYAWAN" },
      orderBy: { nama: "asc" },
    }),
    prisma.pelamar.findMany({
      where: { tipe: "MAGANG" },
      orderBy: { createdAt: "desc" },
      include: { lowongan: { select: { judul: true, divisi: true } } },
    }),
  ]);

  const karyawan = karyawanRaw.map((k) => ({
    ...k,
    tanggalMasuk: k.tanggalMasuk ? k.tanggalMasuk.toISOString() : null,
    tanggalLahir: k.tanggalLahir ? k.tanggalLahir.toISOString() : null,
    gajiPokok: k.gajiPokok != null ? Number(k.gajiPokok) : null,
  }));

  const pelamarMagang = pelamarMagangRaw.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
    lowongan: p.lowongan ? { judul: p.lowongan.judul, divisi: p.lowongan.divisi } : null,
  }));

  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const session = token ? await verifyToken(token) : null;
  const canManage = ["SUPER_ADMIN", "ADMIN", "ADMIN_PERTANIAN"].includes(session?.role ?? "");

  return (
    <div className="space-y-6 min-w-0">
      <KaryawanContent karyawan={karyawan} pelamarMagang={pelamarMagang} canManage={canManage} />
    </div>
  );
}