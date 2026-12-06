export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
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
    gajiPokok: k.gajiPokok ? Number(k.gajiPokok) : null,
  }));

  const pelamarMagang = pelamarMagangRaw.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
    lowongan: p.lowongan ? { judul: p.lowongan.judul, divisi: p.lowongan.divisi } : null,
  }));

  return (
    <div className="space-y-6 min-w-0">
      <KaryawanContent karyawan={karyawan} pelamarMagang={pelamarMagang} />
    </div>
  );
}