export const dynamic = 'force-dynamic';

import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Paperclip } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatKuantitas } from "@/lib/format-keuangan";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function formatDate(value: Date | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

// Detail Pengiriman: terhubung ke Pesanan asal, tanpa transaksi keuangan.
export default async function DetailPengirimanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await prisma.pengirimanPenjualan.findUnique({
    where: { id },
    include: {
      pelanggan: true,
      pesanan: { select: { id: true, noDokumen: true, tanggal: true, total: true, status: true } },
      items: { orderBy: { id: "asc" } },
      lampiran: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!data) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/keuangan/penjualan?tab=pengiriman"
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Kembali ke Pengiriman
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Detail Pengiriman {data.noPengiriman}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Dari Pesanan{" "}
            <Link href={`/keuangan/penjualan/pesanan/${data.pesanan.id}`} className="text-green-700 hover:underline">
              {data.pesanan.noDokumen}
            </Link>{" "}
            · {data.pelanggan.nama}
          </p>
        </div>
        <Link
          href={`/keuangan/penjualan/penagihan/baru?dariPengiriman=${data.id}`}
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Buat Penagihan
        </Link>
      </div>

      <Card className="border-slate-200">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-base">Informasi Pengiriman</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">No. Pengiriman</div>
            <div className="mt-0.5 text-sm font-medium">{data.noPengiriman}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Pelanggan</div>
            <div className="mt-0.5 text-sm font-medium">{data.pelanggan.nama}</div>
            {data.pelanggan.email && <div className="text-xs text-slate-500">{data.pelanggan.email}</div>}
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Tgl. Pengiriman</div>
            <div className="mt-0.5 text-sm">{formatDate(data.tanggalPengiriman ?? data.createdAt)}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Nomor Pesanan</div>
            <div className="mt-0.5 text-sm">{data.pesanan.noDokumen}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">No. Transaksi</div>
            <div className="mt-0.5 text-sm">{data.noTransaksi || "—"}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Kirim Melalui</div>
            <div className="mt-0.5 text-sm">{data.kirimMelalui || "—"}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">No. Pelacakan</div>
            <div className="mt-0.5 text-sm">{data.noPelacakan || "—"}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Gudang</div>
            <div className="mt-0.5 text-sm">{data.gudang || "—"}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">No. Referensi Pelanggan</div>
            <div className="mt-0.5 text-sm">{data.noRefPelanggan || "—"}</div>
          </div>
          {data.alamatPengiriman && (
            <div className="sm:col-span-3">
              <div className="text-xs uppercase tracking-wide text-slate-500">Alamat Pengiriman</div>
              <div className="mt-0.5 text-sm text-slate-600">{data.alamatPengiriman}</div>
            </div>
          )}
          {data.pesan && (
            <div className="sm:col-span-3">
              <div className="text-xs uppercase tracking-wide text-slate-500">Pesan</div>
              <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-600">{data.pesan}</p>
            </div>
          )}
          {data.memo && (
            <div className="sm:col-span-3">
              <div className="text-xs uppercase tracking-wide text-slate-500">Memo</div>
              <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-600">{data.memo}</p>
            </div>
          )}
          {data.lampiran.length > 0 && (
            <div className="sm:col-span-3">
              <div className="mb-1.5 text-xs uppercase tracking-wide text-slate-500">Lampiran ({data.lampiran.length})</div>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {data.lampiran.map((l) => (
                  <li key={l.id}>
                    <a
                      href={l.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      <Paperclip className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{l.fileName}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-base">Produk Dikirim</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Kuantitas</TableHead>
                  <TableHead>Unit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((it) => (
                  <TableRow key={it.id}>
                    <TableCell className="text-sm">{it.deskripsi}</TableCell>
                    <TableCell className="text-right text-sm">{formatKuantitas(it.kuantitas)}</TableCell>
                    <TableCell className="text-sm text-slate-500">{it.unit}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Pengiriman tidak mencatat pemasukan — piutang baru terbentuk saat dibuat Penagihan.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
