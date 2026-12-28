"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  ArrowLeftRight,
  ChevronDown,
  ClipboardList,
  Clock,
  FileText,
  MessageSquare,
  PackageSearch,
  Paperclip,
  Pencil,
  Plus,
  ScrollText,
  Search,
  ShoppingCart,
  Tags,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatKuantitas, formatRupiahDesimal } from "@/lib/format-keuangan";

// Halaman Pembelian PT BST. Tab Faktur memakai data nyata (FakturPembelian +
// Tagihan HUTANG); tab lain masih tahap UI (empty state, tanpa dummy).

type TabKey = "faktur" | "tukar-faktur" | "pengiriman" | "pesanan" | "penawaran" | "permintaan";

const TABS: { key: TabKey; label: string }[] = [
  { key: "faktur", label: "Faktur" },
  { key: "tukar-faktur", label: "Tukar Faktur" },
  { key: "pengiriman", label: "Pengiriman" },
  { key: "pesanan", label: "Pesanan" },
  { key: "penawaran", label: "Penawaran" },
  { key: "permintaan", label: "Permintaan" },
];

export type FakturRow = {
  id: string;
  noFaktur: string;
  supplier: string;
  tanggal: string;
  jatuhTempo: string | null;
  status: "BELUM_LUNAS" | "LUNAS_SEBAGIAN" | "LUNAS";
  telat: boolean;
  sisa: number;
  total: number;
  tagihanId: string | null;
  pesan?: string | null;
  memo?: string | null;
  lampiranCount?: number;
};

export type PembelianSummary = {
  belumDibayar: number;
  belumDibayarCount: number;
  telatDibayar: number;
  telatDibayarCount: number;
  pelunasan30Hari: number;
  pelunasan30Count: number;
};

export type DokumenBeliRow = {
  id: string;
  tipe: "PERMINTAAN" | "PENAWARAN" | "PESANAN" | "TUKAR_FAKTUR";
  noDokumen: string;
  pihak: string;
  tanggal: string;
  jatuhTempo: string | null;
  status: string;
  total: number;
  pesan?: string | null;
  memo?: string | null;
  lampiranCount?: number;
};

export type PengirimanBeliRow = {
  id: string;
  noPengiriman: string;
  pesananId: string;
  pesananNo: string;
  supplier: string;
  tanggal: string;
  jumlahItem: number;
  status: string;
  pesan?: string | null;
  memo?: string | null;
  lampiranCount?: number;
};

type LampiranDetail = {
  id?: string;
  fileName: string;
  fileUrl: string;
};

type DetailItem = {
  id: string;
  deskripsi: string;
  kuantitas: number;
  unit: string;
  harga: number;
  jumlah: number;
};

type DetailPembayaran = {
  id: string;
  tanggal: string;
  sumberDana: string;
  jumlah: number;
  keterangan: string | null;
  kategori: string | null;
  kodeAkun: string | null;
};

type DetailTagihan = {
  id: string;
  status: string;
  sisa: number;
  jumlah: number;
  noInvoice: string | null;
  pembayaran: DetailPembayaran[];
};

type FakturDetailData = {
  id: string;
  noFaktur: string;
  tanggal: string;
  jatuhTempo: string | null;
  total: number;
  items: DetailItem[];
  tagihan: DetailTagihan | null;
  pesan?: string | null;
  memo?: string | null;
  lampiran?: LampiranDetail[];
};

type RujukanHutang = {
  id: string;
  jatuhTempo: string | null;
  status: string;
  jumlah: number;
  sisa: number;
  fakturPembelian: { noFaktur: string } | null;
};

type DokumenRingkas = { id: string; noDokumen: string };

type DokumenBeliDetailData = {
  status: string;
  tanggal: string;
  jatuhTempo: string | null;
  total: number;
  items: DetailItem[];
  rujukanHutang: RujukanHutang[];
  sumber: DokumenRingkas[];
  turunan: DokumenRingkas[];
  pengiriman: { id: string; noPengiriman: string }[];
  faktur: { id: string; noFaktur: string }[];
  pesan?: string | null;
  memo?: string | null;
  lampiran?: LampiranDetail[];
};

type PengirimanBeliDetailData = {
  tanggalPengiriman: string | null;
  createdAt: string;
  pesanan: { noDokumen: string } | null;
  noTransaksi: string | null;
  noRefSupplier: string | null;
  gudang: string | null;
  pesan?: string | null;
  memo?: string | null;
  lampiran?: LampiranDetail[];
  items: { id: string; deskripsi: string; kuantitas: number; unit: string }[];
};

function DetailMetadata({
  pesan,
  memo,
  lampiran,
}: {
  pesan?: string | null;
  memo?: string | null;
  lampiran?: LampiranDetail[];
}) {
  const files = lampiran ?? [];
  if (!pesan && !memo && files.length === 0) return null;
  return (
    <div className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
      {pesan && (
        <div>
          <div className="mb-0.5 font-medium text-slate-600">Pesan</div>
          <p className="whitespace-pre-wrap text-slate-700">{pesan}</p>
        </div>
      )}
      {memo && (
        <div>
          <div className="mb-0.5 font-medium text-slate-600">Memo</div>
          <p className="whitespace-pre-wrap text-slate-700">{memo}</p>
        </div>
      )}
      {files.length > 0 && (
        <div>
          <div className="mb-1 flex items-center gap-1 font-medium text-slate-600">
            <Paperclip className="h-3.5 w-3.5" /> Lampiran ({files.length})
          </div>
          <ul className="grid gap-1 sm:grid-cols-2">
            {files.map((f) => (
              <li key={f.id ?? f.fileUrl}>
                <a
                  href={f.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1 text-slate-700 hover:bg-slate-50"
                >
                  <Paperclip className="h-3 w-3 shrink-0" />
                  <span className="truncate">{f.fileName}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function MetadataSummary({
  pesan,
  memo,
  lampiranCount,
}: {
  pesan?: string | null;
  memo?: string | null;
  lampiranCount?: number;
}) {
  const note = pesan || memo;
  if (!note && !lampiranCount) return null;
  return (
    <div className="mt-0.5 flex max-w-[240px] items-center gap-1.5 text-[11px] text-slate-500">
      {note && (
        <>
          <MessageSquare className="h-3 w-3 shrink-0" />
          <span className="truncate" title={note}>{note}</span>
        </>
      )}
      {lampiranCount ? (
        <span className="inline-flex shrink-0 items-center gap-0.5" title={`${lampiranCount} lampiran`}>
          <Paperclip className="h-3 w-3" /> {lampiranCount}
        </span>
      ) : null}
    </div>
  );
}

const SLUG_DOK_BELI: Record<string, string> = {
  PERMINTAAN: "permintaan",
  PENAWARAN: "penawaran",
  PESANAN: "pesanan",
  TUKAR_FAKTUR: "tukar-faktur",
};

// Menu "Buat Pembelian Baru" — semua tombol berfungsi.
const BUAT_ITEMS = [
  { href: "/keuangan/pembelian/faktur/baru", label: "Faktur Pembelian", desc: "Tagihan dari supplier", Icon: ScrollText },
  { href: "/keuangan/pembelian/tukar-faktur/baru", label: "Tukar Faktur", desc: "Penagihan atas faktur berjalan", Icon: ArrowLeftRight },
  { href: "/keuangan/pembelian/pemesanan/baru", label: "Pemesanan Pembelian", desc: "Purchase order ke supplier", Icon: ShoppingCart },
  { href: "/keuangan/pembelian/penawaran/baru", label: "Penawaran Pembelian", desc: "Penawaran harga dari supplier", Icon: Tags },
  { href: "/keuangan/pembelian/permintaan/baru", label: "Permintaan Pembelian", desc: "Permintaan barang internal", Icon: ClipboardList },
];

const STATUS_FILTER_FAKTUR = [
  { value: "", label: "Semua Status" },
  { value: "MENUNGGU", label: "Menunggu Pembayaran" },
  { value: "TELAT", label: "Telat Bayar" },
  { value: "LUNAS", label: "Dibayar" },
  { value: "LUNAS_SEBAGIAN", label: "Dibayar Sebagian" },
  { value: "BELUM_LUNAS", label: "Belum Dibayar" },
];

const STATUS_FILTER: Record<Exclude<TabKey, "faktur">, { value: string; label: string }[]> = {
  "tukar-faktur": [
    { value: "", label: "Semua Status" },
    { value: "belum-ditagih", label: "Belum Ditagih" },
    { value: "telat", label: "Telat Bayar" },
    { value: "dibayar", label: "Dibayar" },
  ],
  pengiriman: [
    { value: "", label: "Semua Status" },
    { value: "belum-ditagih", label: "Belum Ditagih" },
    { value: "selesai", label: "Selesai" },
  ],
  pesanan: [
    { value: "", label: "Semua Status" },
    { value: "belum-ditagih", label: "Belum Ditagih" },
    { value: "sebagian", label: "Dikirim Sebagian" },
    { value: "selesai", label: "Selesai" },
  ],
  penawaran: [
    { value: "", label: "Semua Status" },
    { value: "belum-ditagih", label: "Belum Ditagih" },
    { value: "selesai", label: "Selesai" },
  ],
  permintaan: [
    { value: "", label: "Semua Status" },
    { value: "belum-ditagih", label: "Belum Ditagih" },
    { value: "sebagian", label: "Dibayar Sebagian" },
    { value: "selesai", label: "Selesai" },
  ],
};

const KOLOM: Record<Exclude<TabKey, "faktur">, { head: string[]; emptyText: string; searchPh: string }> = {
  "tukar-faktur": {
    head: ["Tanggal", "No. Tukar Faktur", "Supplier", "Tanggal Jatuh Tempo", "Status", "Total"],
    emptyText: "Belum ada tukar faktur pembelian",
    searchPh: "Cari no. tukar faktur atau nama supplier...",
  },
  pengiriman: {
    head: ["Tanggal", "No. Pengiriman", "No. Pesanan", "Supplier", "Status"],
    emptyText: "Belum ada pengiriman pembelian",
    searchPh: "Cari no. pengiriman atau nama supplier...",
  },
  pesanan: {
    head: ["Tanggal", "No. Pesanan", "Supplier", "Target / Jatuh Tempo", "Status", "Total"],
    emptyText: "Belum ada pesanan pembelian",
    searchPh: "Cari no. pesanan atau nama supplier...",
  },
  penawaran: {
    head: ["Tanggal", "No. Penawaran", "Supplier", "Tanggal Kedaluwarsa", "Status", "Total"],
    emptyText: "Belum ada penawaran pembelian",
    searchPh: "Cari no. penawaran atau nama supplier...",
  },
  permintaan: {
    head: ["Tanggal", "No. Permintaan", "Departemen", "Tanggal Dibutuhkan", "Status"],
    emptyText: "Belum ada permintaan pembelian",
    searchPh: "Cari no. permintaan atau departemen...",
  },
};

function formatDate(value: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  // Kunci ke WIB agar konsisten dengan halaman detail (server bisa UTC).
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}

function displayStatus(r: FakturRow): { label: string; variant: "sehat" | "destructive" | "info" | "warning" } {
  if (r.status === "LUNAS") return { label: "Dibayar", variant: "sehat" };
  if (r.telat) return { label: "Telat Bayar", variant: "destructive" };
  if (r.status === "LUNAS_SEBAGIAN") return { label: "Dibayar Sebagian", variant: "info" };
  return { label: "Menunggu Pembayaran", variant: "warning" };
}

function matchStatus(r: FakturRow, f: string) {
  switch (f) {
    case "LUNAS":
      return r.status === "LUNAS";
    case "LUNAS_SEBAGIAN":
      return r.status === "LUNAS_SEBAGIAN";
    case "BELUM_LUNAS":
      return r.status === "BELUM_LUNAS";
    case "TELAT":
      return r.telat;
    case "MENUNGGU":
      return r.status !== "LUNAS" && !r.telat;
    default:
      return true;
  }
}

function BuatPembelianDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open ]);

  return (
    <div ref={ref} className="relative">
      <Button onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}>
        <Plus className="h-4 w-4" /> Buat Pembelian Baru
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
        >
          {BUAT_ITEMS.map(({ href, label, desc, Icon }) => {
            const inner = (
              <>
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
                  <Icon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-sm font-medium text-slate-900">{label}</span>
                  <span className="block text-xs text-slate-500">{desc}{!href ? " (Segera hadir)" : ""}</span>
                </span>
              </>
            );
            return href ? (
              <Link
                key={label}
                href={href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
              >
                {inner}
              </Link>
            ) : (
              <button
                key={label}
                type="button"
                role="menuitem"
                title="Segera hadir"
                disabled
                className="flex w-full cursor-not-allowed items-start gap-3 px-4 py-3 text-left opacity-60"
              >
                {inner}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  note,
  tone,
  Icon,
}: {
  label: string;
  value: number;
  note: string;
  tone: "amber" | "red" | "green";
  Icon: React.ElementType;
}) {
  const tones = {
    amber: { box: "border-amber-200 bg-amber-50", text: "text-amber-700", icon: "text-amber-600" },
    red: { box: "border-red-200 bg-red-50", text: "text-red-700", icon: "text-red-500" },
    green: { box: "border-green-200 bg-green-50", text: "text-green-700", icon: "text-green-600" },
  }[tone];
  return (
    <Card className={`rounded-2xl border shadow-sm ${tones.box}`}>
      <CardContent className="p-5">
        <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-slate-500">
          <Icon aria-hidden="true" className={`h-4 w-4 ${tones.icon}`} />
          <span>{label}</span>
        </div>
        <div className={`mt-3 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${tones.text}`}>
          {formatRupiahDesimal(value)}
        </div>
        <div className="mt-1.5 text-xs text-slate-500">{note}</div>
      </CardContent>
    </Card>
  );
}

function EmptyTabTable({ tabKey }: { tabKey: Exclude<TabKey, "faktur"> }) {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const meta = KOLOM[tabKey];

  return (
    <Card className="border-slate-200">
      <CardContent className="p-0">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:max-w-56" aria-label="Filter status">
            {STATUS_FILTER[tabKey].map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
          <div className="relative sm:max-w-xs sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={meta.searchPh}
              className="pl-9 pr-9"
              aria-label={meta.searchPh}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                title="Bersihkan pencarian"
                aria-label="Bersihkan pencarian"
                className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                {meta.head.map((h) => (
                  <TableHead key={h} className={h === "Total" ? "text-right" : undefined}>
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell colSpan={meta.head.length} className="py-10 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                      <PackageSearch className="h-5 w-5" />
                    </span>
                    <p className="text-sm font-medium text-slate-500">{meta.emptyText}</p>
                    <p className="text-xs text-slate-500">Data akan tampil setelah fungsi pembelian dibuat.</p>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
        <div className="border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500">0 dari 0 dokumen</div>
      </CardContent>
    </Card>
  );
}

// Tabel dokumen pembelian per tab: klik No. membuka popup seperti Penjualan.
function DokumenBeliTable({
  rows,
  tempoLabel,
  noLabel,
  pihakLabel,
  emptyText,
  deletingId,
  onDelete,
  onOpenDetail,
}: {
  rows: DokumenBeliRow[];
  tempoLabel: string;
  noLabel: string;
  pihakLabel: string;
  emptyText: string;
  deletingId: string | null;
  onDelete: (row: DokumenBeliRow) => void;
  onOpenDetail: (row: DokumenBeliRow) => void;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (status && r.status !== status) return false;
      if (q && !`${r.noDokumen} ${r.id} ${r.pihak}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, status, search]);

  return (
    <Card className="border-slate-200">
      <CardContent className="p-0">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:max-w-56">
            <option value="">Semua Status</option>
            <option value="BELUM_DITAGIH">Belum Ditagih</option>
            <option value="TERBUKA">Terbuka</option>
            <option value="SELESAI">Selesai</option>
          </Select>
          <div className="relative sm:max-w-xs sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari no. dokumen atau nama..."
              className="pl-9 pr-9"
              aria-label="Cari no. dokumen atau nama"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                title="Bersihkan pencarian"
                aria-label="Bersihkan pencarian"
                className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                <TableHead>{noLabel}</TableHead>
                <TableHead>{pihakLabel}</TableHead>
                <TableHead>{tempoLabel}</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-slate-500">
                    {rows.length === 0 ? emptyText : "Tidak ada data yang cocok dengan filter"}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs text-slate-500">{formatDate(r.tanggal)}</TableCell>
                    <TableCell className="text-xs font-medium" title={r.id}>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(r)}
                        className="text-left text-slate-700 underline decoration-dotted hover:text-slate-900"
                        title={r.noDokumen}
                      >
                        {r.noDokumen}
                      </button>
                    </TableCell>
                    <TableCell className="text-sm text-slate-700">
                      {r.pihak}
                      <MetadataSummary pesan={r.pesan} memo={r.memo} lampiranCount={r.lampiranCount} />
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{formatDate(r.jatuhTempo)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={r.status === "SELESAI" ? "sehat" : r.status === "TERBUKA" ? "info" : "gray"}
                        className="text-xs"
                      >
                        {r.status === "SELESAI" ? "Selesai" : r.status === "TERBUKA" ? "Terbuka" : "Belum Ditagih"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium tracking-tight">
                      {formatRupiahDesimal(r.total)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Link
                          href={`/keuangan/pembelian/dokumen/${SLUG_DOK_BELI[r.tipe]}/${r.id}/ubah`}
                          title="Ubah dengan form yang sama"
                          aria-label={`Ubah ${r.noDokumen}`}
                          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-7 w-7 rounded-full")}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="h-7 w-7 rounded-full"
                          title="Hapus dokumen"
                          aria-label={`Hapus ${r.noDokumen}`}
                          disabled={deletingId === r.id}
                          onClick={() => onDelete(r)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          {filtered.length} dari {rows.length} dokumen
        </div>
      </CardContent>
    </Card>
  );
}

export function PembelianContent({
  summary,
  faktur,
  docs,
  kirim,
  initialTab,
}: {
  summary: PembelianSummary;
  faktur: FakturRow[];
  docs: DokumenBeliRow[];
  kirim: PengirimanBeliRow[];
  initialTab: TabKey;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [kirimStatus, setKirimStatus] = useState("");
  const [kirimSearch, setKirimSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [deleteFaktur, setDeleteFaktur] = useState<FakturRow|null>(null);
  const [deleteDokumenBeli, setDeleteDokumenBeli] = useState<DokumenBeliRow|null>(null);
  const [deleteKirimBeli, setDeleteKirimBeli] = useState<PengirimanBeliRow|null>(null);
  const [dokDetailRow, setDokDetailRow] = useState<DokumenBeliRow | null>(null);
  const [dokDetailData, setDokDetailData] = useState<DokumenBeliDetailData | null>(null);
  const [dokDetailLoading, setDokDetailLoading] = useState(false);
  const [dokError, setDokError] = useState("");
  const [kirimDetailRow, setKirimDetailRow] = useState<PengirimanBeliRow | null>(null);
  const [kirimDetailData, setKirimDetailData] = useState<PengirimanBeliDetailData | null>(null);
  const [kirimDetailLoading, setKirimDetailLoading] = useState(false);
  const [detailRow, setDetailRow] = useState<FakturRow | null>(null);
  const [detailData, setDetailData] = useState<FakturDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [paymentTargetId, setPaymentTargetId] = useState<string | null>(null);
  const [paymentTargetLabel, setPaymentTargetLabel] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const todayInputLocal = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  const [paymentForm, setPaymentForm] = useState({ jumlahBayar: "", sumberDana: "KAS" as "KAS" | "BANK" | "TABUNGAN", tanggal: todayInputLocal(), keterangan: "" });
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const openDetail = async (row: FakturRow) => {
    setDetailRow(row);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const res = await fetch(`/api/pembelian/faktur/${encodeURIComponent(row.id)}`, { credentials: "include" });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.success) {
        setDetailData(result.data);
        const tagihan = result.data?.tagihan;
        if (tagihan?.id) {
          setPaymentTargetId(tagihan.id);
          setPaymentTargetLabel(`${row.noFaktur} — ${row.supplier}`);
        } else {
          setPaymentTargetId(null);
          setPaymentTargetLabel("");
        }
      }
    } catch {
      // ignore
    } finally {
      setDetailLoading(false);
    }
  };

  const submitPayment = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!paymentTargetId) return;
    setPaymentSaving(true);
    setPaymentError("");
    try {
      const res = await fetch(`/api/tagihan/${encodeURIComponent(paymentTargetId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jumlahBayar: Number(paymentForm.jumlahBayar),
          sumberDana: paymentForm.sumberDana,
          tanggal: paymentForm.tanggal || undefined,
          keterangan: paymentForm.keterangan.trim() || undefined,
        }),
      });
      const result = await res.json().catch(() => ({ message: "Gagal mencatat pembayaran" }));
      if (!res.ok) {
        const detail = Array.isArray((result as { errors?: { message: string }[] }).errors)
          ? (result as { errors: { message: string }[] }).errors.map((x) => x.message).join("; ")
          : null;
        throw new Error(detail || result.message || "Gagal mencatat pembayaran");
      }
      setPaymentOpen(false);
      setDetailRow(null);
      setDetailData(null);
      setPaymentTargetId(null);
      router.refresh();
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "Gagal mencatat pembayaran");
    } finally {
      setPaymentSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faktur.filter((r) => {
      if (!matchStatus(r, status)) return false;
      if (q && !`${r.noFaktur} ${r.supplier}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [faktur, status, search]);

  const hapusFaktur = (row: FakturRow) => {
    setDeleteFaktur(row);
  };

  const confirmDeleteFaktur = async () => {
    if (!deleteFaktur) return;
    setDeletingId(deleteFaktur.id);
    setActionError("");
    try {
      const res = await fetch(`/api/pembelian/faktur/${encodeURIComponent(deleteFaktur.id)}`, { method: "DELETE" });
      const result = await res.json().catch(() => ({ message: "Gagal menghapus faktur" }));
      if (!res.ok) throw new Error(result.message || "Gagal menghapus faktur");
      router.refresh();
      setDeleteFaktur(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Gagal menghapus faktur");
      throw e;
    } finally {
      setDeletingId(null);
    }
  };

  const openDokDetail = async (row: DokumenBeliRow) => {
    setDokDetailRow(row);
    setDokDetailLoading(true);
    setDokDetailData(null);
    setDokError("");
    try {
      const res = await fetch(`/api/pembelian/dokumen/${encodeURIComponent(row.id)}`, { credentials: "include" });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.success) setDokDetailData(result.data);
    } catch {
      // ignore
    } finally {
      setDokDetailLoading(false);
    }
  };

  const openKirimDetail = async (row: PengirimanBeliRow) => {
    setKirimDetailRow(row);
    setKirimDetailLoading(true);
    setKirimDetailData(null);
    try {
      const res = await fetch(`/api/pembelian/pengiriman/${encodeURIComponent(row.id)}`, { credentials: "include" });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.success) setKirimDetailData(result.data);
    } catch {
      // ignore
    } finally {
      setKirimDetailLoading(false);
    }
  };

  const hapusDokumenRow = (row: DokumenBeliRow) => {
    setDeleteDokumenBeli(row);
  };

  const confirmDeleteDokumenBeli = async () => {
    if (!deleteDokumenBeli) return;
    setDeletingId(deleteDokumenBeli.id);
    setActionError("");
    try {
      const res = await fetch(`/api/pembelian/dokumen/${encodeURIComponent(deleteDokumenBeli.id)}`, { method: "DELETE" });
      const result = await res.json().catch(() => ({ message: "Gagal menghapus dokumen" }));
      if (!res.ok) throw new Error(result.message || "Gagal menghapus dokumen");
      router.refresh();
      setDeleteDokumenBeli(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Gagal menghapus dokumen");
      throw e;
    } finally {
      setDeletingId(null);
    }
  };

  const hapusKirim = (row: PengirimanBeliRow) => {
    setDeleteKirimBeli(row);
  };

  const confirmDeleteKirimBeli = async () => {
    if (!deleteKirimBeli) return;
    setDeletingId(deleteKirimBeli.id);
    setActionError("");
    try {
      const res = await fetch(`/api/pembelian/pengiriman/${encodeURIComponent(deleteKirimBeli.id)}`, { method: "DELETE" });
      const result = await res.json().catch(() => ({ message: "Gagal menghapus pengiriman" }));
      if (!res.ok) throw new Error(result.message || "Gagal menghapus pengiriman");
      router.refresh();
      setDeleteKirimBeli(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Gagal menghapus pengiriman");
      throw e;
    } finally {
      setDeletingId(null);
    }
  };

  const filteredKirim = useMemo(() => {
    const q = kirimSearch.trim().toLowerCase();
    return kirim.filter((p) => {
      if (kirimStatus && p.status !== kirimStatus) return false;
      if (q && !`${p.noPengiriman} ${p.pesananNo} ${p.supplier}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [kirim, kirimStatus, kirimSearch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Pembelian</h1>
          <p className="mt-1 text-sm text-slate-500">
            Faktur, pengiriman, pesanan, penawaran, dan permintaan pembelian PT Bumi Surya Farm
          </p>
        </div>
        <div className="flex items-center gap-2">
          <BuatPembelianDropdown />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <SummaryCard
          label="Faktur Belum Dibayar"
          value={summary.belumDibayar}
          note={`${summary.belumDibayarCount} faktur terbuka`}
          tone="amber"
          Icon={FileText}
        />
        <SummaryCard
          label="Faktur Telat Dibayar"
          value={summary.telatDibayar}
          note={`${summary.telatDibayarCount} lewat jatuh tempo`}
          tone="red"
          Icon={Clock}
        />
        <SummaryCard
          label="Pelunasan 30 Hari Terakhir"
          value={summary.pelunasan30Hari}
          note={`${summary.pelunasan30Count} pelunasan 30 hari terakhir`}
          tone="green"
          Icon={TrendingUp}
        />
      </div>

      <div className="inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full bg-slate-100 p-1 text-xs font-medium">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 transition-colors ${
              tab === t.key ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "faktur" && (
        <Card className="border-slate-200">
          <CardContent className="p-0">
            <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
              <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:max-w-56" aria-label="Filter status">
                {STATUS_FILTER_FAKTUR.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
              <div className="relative sm:max-w-xs sm:flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari no. faktur atau nama supplier..."
                  className="pl-9 pr-9"
                  aria-label="Cari no. faktur atau nama supplier"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    title="Bersihkan pencarian"
                    aria-label="Bersihkan pencarian"
                    className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            {actionError && (
              <div className="border-b border-slate-100 px-4 py-2.5 text-xs text-red-600">{actionError}</div>
            )}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Tanggal</TableHead>
                    <TableHead>No. Faktur</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Tanggal Jatuh Tempo</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Sisa Utang</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="py-10 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <PackageSearch className="h-5 w-5" />
                          </span>
                          <p className="text-sm font-medium text-slate-500">
                            {faktur.length === 0 ? "Belum ada faktur pembelian" : "Tidak ada faktur yang cocok dengan filter"}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((r) => {
                      const st = displayStatus(r);
                      return (
                        <TableRow key={r.id}>
                          <TableCell className="text-xs text-slate-500">{formatDate(r.tanggal)}</TableCell>
                          <TableCell>
                            <button
                              type="button"
                              onClick={() => openDetail(r)}
                              className="text-left text-xs font-medium text-slate-700 underline decoration-dotted hover:text-slate-900"
                              title={r.noFaktur}
                            >
                              {r.noFaktur}
                            </button>
                          </TableCell>
                          <TableCell className="text-sm text-slate-700">
                            {r.supplier}
                            <MetadataSummary pesan={r.pesan} memo={r.memo} lampiranCount={r.lampiranCount} />
                          </TableCell>
                          <TableCell className="text-xs text-slate-500">{formatDate(r.jatuhTempo)}</TableCell>
                          <TableCell>
                            <Badge variant={st.variant} className="text-xs">
                              {st.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right text-sm font-medium tracking-tight">
                            {formatRupiahDesimal(r.sisa)}
                          </TableCell>
                          <TableCell className="text-right text-sm text-slate-500">
                            {formatRupiahDesimal(r.total)}
                          </TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Link
                                href={`/keuangan/pembelian/faktur/${r.id}/ubah`}
                                title="Ubah faktur"
                                aria-label={`Ubah ${r.noFaktur}`}
                                className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-7 w-7 rounded-full")}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Link>
                              <Button
                                variant="destructive"
                                size="sm"
                                className="h-7 w-7 rounded-full"
                                title="Hapus faktur"
                                aria-label={`Hapus ${r.noFaktur}`}
                                disabled={deletingId === r.id}
                                onClick={() => hapusFaktur(r)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
              {filtered.length} dari {faktur.length} faktur
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detail Faktur — popup seperti Detail Penagihan di Penjualan */}
      <Dialog open={Boolean(detailRow)} onOpenChange={(v) => { if (!v) { setDetailRow(null); setDetailData(null); setPaymentTargetId(null); } }}>
        <DialogContent onClose={() => { setDetailRow(null); setDetailData(null); setPaymentTargetId(null); }} className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detail Faktur</DialogTitle>
            <DialogDescription>
              {detailRow ? `${detailRow.noFaktur} — ${detailRow.supplier}` : ""}
            </DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <p className="py-6 text-center text-sm text-slate-500">Memuat detail...</p>
          ) : detailData ? (
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="col-span-2">
                  <div className="text-xs uppercase tracking-wide text-slate-500">No. Faktur</div>
                  <div className="font-medium truncate max-w-full">{detailData.noFaktur || detailData.id}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Tanggal</div>
                  <div>{formatDate(detailData.tanggal)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Jatuh Tempo</div>
                  <div>{formatDate(detailData.jatuhTempo)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Status</div>
                  <div>
                    <Badge variant={detailData.tagihan?.status === "LUNAS" ? "sehat" : detailData.tagihan?.status === "LUNAS_SEBAGIAN" ? "info" : "warning"} className="text-xs">
                      {detailData.tagihan?.status === "LUNAS" ? "Dibayar" : detailData.tagihan?.status === "LUNAS_SEBAGIAN" ? "Dibayar Sebagian" : "Menunggu Pembayaran"}
                    </Badge>
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Total</div>
                  <div className="font-medium">{formatRupiahDesimal(detailData.total)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Sisa</div>
                  <div className="font-medium">{formatRupiahDesimal(detailData.tagihan?.sisa ?? detailData.total)}</div>
                </div>
              </div>
              <div>
                <div className="mb-2 text-xs font-medium text-slate-600">Detail Produk</div>
                <div className="max-h-48 overflow-auto rounded-lg border border-slate-100">
                  {detailData.items?.length ? (
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2 text-left">Produk</th>
                          <th className="px-3 py-2 text-right">Qty</th>
                          <th className="px-3 py-2 text-left">Satuan</th>
                          <th className="px-3 py-2 text-right">Harga Satuan</th>
                          <th className="px-3 py-2 text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detailData.items.map((it) => (
                          <tr key={it.id} className="border-t border-slate-100">
                            <td className="px-3 py-2">{it.deskripsi}</td>
                            <td className="px-3 py-2 text-right">{formatKuantitas(it.kuantitas)}</td>
                            <td className="px-3 py-2">{it.unit}</td>
                            <td className="px-3 py-2 text-right">{formatRupiahDesimal(it.harga)}</td>
                            <td className="px-3 py-2 text-right font-medium">{formatRupiahDesimal(it.jumlah)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="px-3 py-6 text-center text-slate-500">Tidak ada rincian produk</p>
                  )}
                </div>
              </div>
              <div>
                <div className="mb-2 text-xs font-medium text-slate-600">Riwayat Pembayaran</div>
                <div className="max-h-48 overflow-auto rounded-lg border border-slate-100">
                  {detailData.tagihan?.pembayaran?.length ? (
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2 text-left">Tanggal</th>
                          <th className="px-3 py-2 text-left">Kas/Bank</th>
                          <th className="px-3 py-2 text-left">Akun COA</th>
                          <th className="px-3 py-2 text-right">Jumlah</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detailData.tagihan.pembayaran.map((p) => (
                          <tr key={p.id} className="border-t border-slate-100">
                            <td className="px-3 py-2">{formatDate(p.tanggal)}</td>
                            <td className="px-3 py-2">{p.sumberDana}</td>
                            <td className="px-3 py-2">{p.kodeAkun ? `${p.kodeAkun} - ` : ""}{p.kategori ?? p.kodeAkun ?? "—"}</td>
                            <td className="px-3 py-2 text-right">{formatRupiahDesimal(p.jumlah)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="px-3 py-6 text-center text-slate-500">Belum ada pembayaran</p>
                  )}
                </div>
              </div>
              <DetailMetadata pesan={detailData.pesan} memo={detailData.memo} lampiran={detailData.lampiran} />
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={() => { setDetailRow(null); setDetailData(null); setPaymentTargetId(null); }} className="w-full sm:w-auto">Tutup</Button>
                {detailRow && (
                  <Link href={`/keuangan/pembelian/faktur/${detailRow.id}`} className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>
                    Lihat halaman
                  </Link>
                )}
                {detailData.tagihan && detailData.tagihan.status !== "LUNAS" && Number(detailData.tagihan.sisa) > 0 && (
                  <Button onClick={() => { setPaymentForm({ jumlahBayar: "", sumberDana: "KAS", tanggal: todayInputLocal(), keterangan: "" }); setPaymentError(""); setPaymentOpen(true); }} className="w-full sm:w-auto">Bayar Utang</Button>
                )}
              </div>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">Gagal memuat detail</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Form Pembayaran Utang */}
      <Dialog open={paymentOpen} onOpenChange={(v) => { if (!v) setPaymentOpen(false); }}>
        <DialogContent onClose={() => setPaymentOpen(false)} className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Bayar Utang</DialogTitle>
            <DialogDescription>{paymentTargetLabel}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitPayment} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5">
                <span className="text-xs font-medium text-slate-600">Jumlah Pembayaran *</span>
                <Input
                  type="number"
                  min="1000"
                  step="any"
                  required
                  value={paymentForm.jumlahBayar}
                  onChange={(e) => setPaymentForm(f => ({ ...f, jumlahBayar: e.target.value }))}
                  placeholder="Rp"
                />
              </label>
              <label className="grid gap-1.5">
                <span className="text-xs font-medium text-slate-600">Akun Kas/Bank/Tabungan *</span>
                <Select value={paymentForm.sumberDana} onChange={(e) => setPaymentForm(f => ({ ...f, sumberDana: e.target.value as "KAS" | "BANK" | "TABUNGAN" }))}>
                  <option value="KAS">Kas</option>
                  <option value="BANK">Bank</option>
                  <option value="TABUNGAN">Tabungan</option>
                </Select>
              </label>
              <label className="grid gap-1.5">
                <span className="text-xs font-medium text-slate-600">Tanggal</span>
                <Input type="date" value={paymentForm.tanggal} onChange={(e) => setPaymentForm(f => ({ ...f, tanggal: e.target.value }))} />
              </label>
              <label className="grid gap-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">Keterangan</span>
                <Input value={paymentForm.keterangan} onChange={(e) => setPaymentForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Opsional" />
              </label>
            </div>
            {paymentError && <p className="text-sm text-red-600">{paymentError}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPaymentOpen(false)} disabled={paymentSaving}>Batal</Button>
              <Button type="submit" disabled={paymentSaving}>{paymentSaving ? "Menyimpan..." : "Buat Pembayaran"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {tab === "pengiriman" && (
        <Card className="border-slate-200">
          <CardContent className="p-0">
            <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
              <Select value={kirimStatus} onChange={(e) => setKirimStatus(e.target.value)} className="sm:max-w-56">
                <option value="">Semua Status</option>
                <option value="BELUM_DITAGIH">Belum Ditagih</option>
                <option value="SELESAI">Selesai</option>
              </Select>
              <div className="relative sm:max-w-xs sm:flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <Input
                  value={kirimSearch}
                  onChange={(e) => setKirimSearch(e.target.value)}
                  placeholder="Cari no. pengiriman atau nama supplier..."
                  className="pl-9 pr-9"
                  aria-label="Cari no. pengiriman atau nama supplier"
                />
                {kirimSearch && (
                  <button
                    type="button"
                    onClick={() => setKirimSearch("")}
                    title="Bersihkan pencarian"
                    aria-label="Bersihkan pencarian"
                    className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            {actionError && (
              <div className="border-b border-slate-100 px-4 py-2.5 text-xs text-red-600">{actionError}</div>
            )}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>No. Pengiriman</TableHead>
                    <TableHead>No. Pesanan Asal</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Item</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredKirim.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-8 text-center text-slate-500">
                        {kirim.length === 0 ? "Belum ada penerimaan barang" : "Tidak ada penerimaan yang cocok dengan filter"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredKirim.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="text-xs text-slate-500">{formatDate(p.tanggal)}</TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => openKirimDetail(p)}
                            className="text-left text-xs font-medium text-slate-700 underline decoration-dotted hover:text-slate-900"
                            title={p.noPengiriman}
                          >
                            {p.noPengiriman}
                          </button>
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">{p.pesananNo}</TableCell>
                        <TableCell className="text-sm text-slate-700">
                          {p.supplier}
                          <MetadataSummary pesan={p.pesan} memo={p.memo} lampiranCount={p.lampiranCount} />
                        </TableCell>
                        <TableCell>
                          <Badge variant={p.status === "SELESAI" ? "sehat" : "gray"} className="text-xs">
                            {p.status === "SELESAI" ? "Selesai" : "Belum Ditagih"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-sm">{p.jumlahItem} baris</TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 rounded-full"
                              title="Lihat detail penerimaan"
                              aria-label={`Detail ${p.noPengiriman}`}
                              onClick={() => openKirimDetail(p)}
                            >
                              <Search className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              className="h-7 w-7 rounded-full"
                              title="Hapus penerimaan"
                              aria-label={`Hapus ${p.noPengiriman}`}
                              disabled={deletingId === p.id}
                              onClick={() => hapusKirim(p)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              {filteredKirim.length} dari {kirim.length} penerimaan · Penerimaan tidak memengaruhi Kas/Utang
            </div>
          </CardContent>
        </Card>
      )}
      {tab === "pesanan" && (
        <DokumenBeliTable
          rows={docs.filter((d) => d.tipe === "PESANAN")}
          tempoLabel="Target / Jatuh Tempo"
          noLabel="No. Pesanan"
          pihakLabel="Supplier"
          emptyText="Belum ada pesanan pembelian"
          deletingId={deletingId}
          onDelete={hapusDokumenRow}
          onOpenDetail={openDokDetail}
        />
      )}
      {tab === "penawaran" && (
        <DokumenBeliTable
          rows={docs.filter((d) => d.tipe === "PENAWARAN")}
          tempoLabel="Tanggal Kedaluwarsa"
          noLabel="No. Penawaran"
          pihakLabel="Supplier"
          emptyText="Belum ada penawaran pembelian"
          deletingId={deletingId}
          onDelete={hapusDokumenRow}
          onOpenDetail={openDokDetail}
        />
      )}
      {tab === "permintaan" && (
        <DokumenBeliTable
          rows={docs.filter((d) => d.tipe === "PERMINTAAN")}
          tempoLabel="Tanggal Dibutuhkan"
          noLabel="No. Permintaan"
          pihakLabel="Departemen"
          emptyText="Belum ada permintaan pembelian"
          deletingId={deletingId}
          onDelete={hapusDokumenRow}
          onOpenDetail={openDokDetail}
        />
      )}
      {tab === "tukar-faktur" && (
        <DokumenBeliTable
          rows={docs.filter((d) => d.tipe === "TUKAR_FAKTUR")}
          tempoLabel="Tanggal Jatuh Tempo"
          noLabel="No. Tukar Faktur"
          pihakLabel="Supplier"
          emptyText="Belum ada tukar faktur pembelian"
          deletingId={deletingId}
          onDelete={hapusDokumenRow}
          onOpenDetail={openDokDetail}
        />
      )}

      {/* Detail Dokumen Pembelian — popup seperti Detail Penagihan */}
      <Dialog open={Boolean(dokDetailRow)} onOpenChange={(v) => { if (!v) { setDokDetailRow(null); setDokDetailData(null); setDokError(""); } }}>
        <DialogContent onClose={() => { setDokDetailRow(null); setDokDetailData(null); setDokError(""); }} className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {dokDetailRow?.tipe === "PENAWARAN" ? "Detail Penawaran" : dokDetailRow?.tipe === "PESANAN" ? "Detail Pesanan" : dokDetailRow?.tipe === "TUKAR_FAKTUR" ? "Detail Tukar Faktur" : "Detail Permintaan"}
            </DialogTitle>
            <DialogDescription>
              {dokDetailRow ? `${dokDetailRow.noDokumen} — ${dokDetailRow.pihak}` : ""}
            </DialogDescription>
          </DialogHeader>
          {dokDetailLoading ? (
            <p className="py-6 text-center text-sm text-slate-500">Memuat detail...</p>
          ) : dokDetailData ? (
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Tanggal</div>
                  <div>{formatDate(dokDetailData.tanggal)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Jatuh Tempo</div>
                  <div>{formatDate(dokDetailData.jatuhTempo)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Status</div>
                  <div>
                    <Badge
                      variant={dokDetailData.status === "SELESAI" ? "sehat" : dokDetailData.status === "TERBUKA" ? "info" : "gray"}
                      className="text-xs"
                    >
                      {dokDetailData.status === "SELESAI" ? "Selesai" : dokDetailData.status === "TERBUKA" ? "Terbuka" : "Belum Ditagih"}
                    </Badge>
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Total</div>
                  <div className="font-medium">{formatRupiahDesimal(dokDetailData.total)}</div>
                </div>
              </div>
              <div>
                <div className="mb-2 text-xs font-medium text-slate-600">Detail Produk</div>
                <div className="max-h-48 overflow-auto rounded-lg border border-slate-100">
                  {dokDetailData.items?.length ? (
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2 text-left">Produk</th>
                          <th className="px-3 py-2 text-right">Qty</th>
                          <th className="px-3 py-2 text-left">Satuan</th>
                          <th className="px-3 py-2 text-right">Harga Satuan</th>
                          <th className="px-3 py-2 text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dokDetailData.items.map((it) => (
                          <tr key={it.id} className="border-t border-slate-100">
                            <td className="px-3 py-2">{it.deskripsi}</td>
                            <td className="px-3 py-2 text-right">{formatKuantitas(it.kuantitas)}</td>
                            <td className="px-3 py-2">{it.unit}</td>
                            <td className="px-3 py-2 text-right">{formatRupiahDesimal(it.harga)}</td>
                            <td className="px-3 py-2 text-right font-medium">{formatRupiahDesimal(it.jumlah)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="px-3 py-6 text-center text-slate-500">Tidak ada rincian produk</p>
                  )}
                </div>
              </div>
              {dokDetailData.rujukanHutang?.length > 0 && (
                <div>
                  <div className="mb-2 text-xs font-medium text-slate-600">Faktur Dirujuk</div>
                  <div className="max-h-48 overflow-auto rounded-lg border border-slate-100">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2 text-left">No. Faktur</th>
                          <th className="px-3 py-2 text-left">Tempo</th>
                          <th className="px-3 py-2 text-left">Status</th>
                          <th className="px-3 py-2 text-right">Jumlah</th>
                          <th className="px-3 py-2 text-right">Sisa</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dokDetailData.rujukanHutang.map((r) => (
                          <tr key={r.id} className="border-t border-slate-100">
                            <td className="px-3 py-2 font-mono text-xs">{r.fakturPembelian?.noFaktur ?? `…${String(r.id).slice(-6).toUpperCase()}`}</td>
                            <td className="px-3 py-2">{formatDate(r.jatuhTempo)}</td>
                            <td className="px-3 py-2">{r.status === "LUNAS" ? "Dibayar" : r.status === "LUNAS_SEBAGIAN" ? "Dibayar Sebagian" : "Menunggu Pembayaran"}</td>
                            <td className="px-3 py-2 text-right">{formatRupiahDesimal(r.jumlah)}</td>
                            <td className="px-3 py-2 text-right font-medium">{formatRupiahDesimal(r.sisa)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {(dokDetailData.sumber?.length > 0 || dokDetailData.turunan?.length > 0 || dokDetailData.pengiriman?.length > 0 || dokDetailData.faktur?.length > 0) && (
                <div className="grid gap-2 text-xs">
                  {dokDetailData.sumber?.length > 0 && (
                    <p className="text-slate-500">Asal: {dokDetailData.sumber.map((s) => s.noDokumen).join(", ")}</p>
                  )}
                  {dokDetailData.turunan?.length > 0 && (
                    <p className="text-slate-500">Turunan: {dokDetailData.turunan.map((t) => t.noDokumen).join(", ")}</p>
                  )}
                  {dokDetailData.pengiriman?.length > 0 && (
                    <p className="text-slate-500">Penerimaan: {dokDetailData.pengiriman.map((p) => p.noPengiriman).join(", ")}</p>
                  )}
                  {dokDetailData.faktur?.length > 0 && (
                    <p className="text-slate-500">Faktur: {dokDetailData.faktur.map((f) => f.noFaktur).join(", ")}</p>
                  )}
                </div>
              )}
              <DetailMetadata pesan={dokDetailData.pesan} memo={dokDetailData.memo} lampiran={dokDetailData.lampiran} />
              {dokError && <p className="text-sm text-red-600">{dokError}</p>}
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={() => { setDokDetailRow(null); setDokDetailData(null); setDokError(""); }} className="w-full sm:w-auto">Tutup</Button>
                {dokDetailRow && (
                  <Link href={`/keuangan/pembelian/dokumen/${SLUG_DOK_BELI[dokDetailRow.tipe]}/${dokDetailRow.id}`} className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>
                    Lihat halaman
                  </Link>
                )}
                {dokDetailRow?.tipe === "PERMINTAAN" && (
                  <Link href={`/keuangan/pembelian/penawaran/baru?dari=${dokDetailRow.id}`} className={cn(buttonVariants({}), "w-full sm:w-auto")}>
                    Buat Penawaran
                  </Link>
                )}
                {dokDetailRow?.tipe === "PENAWARAN" && (
                  <Link href={`/keuangan/pembelian/pemesanan/baru?dari=${dokDetailRow.id}`} className={cn(buttonVariants({}), "w-full sm:w-auto")}>
                    Buat Pesanan
                  </Link>
                )}
                {dokDetailRow?.tipe === "PESANAN" && (
                  <>
                    <Link href={`/keuangan/pembelian/pengiriman/baru?pesananId=${dokDetailRow.id}`} className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>
                      Buat Pengiriman
                    </Link>
                    <Link href={`/keuangan/pembelian/faktur/baru?dariPesanan=${dokDetailRow.id}`} className={cn(buttonVariants({}), "w-full sm:w-auto")}>
                      Buat Faktur
                    </Link>
                  </>
                )}
              </div>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">Gagal memuat detail</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Detail Pengiriman — popup tanpa pembayaran */}
      <Dialog open={Boolean(kirimDetailRow)} onOpenChange={(v) => { if (!v) { setKirimDetailRow(null); setKirimDetailData(null); } }}>
        <DialogContent onClose={() => { setKirimDetailRow(null); setKirimDetailData(null); }} className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detail Pengiriman</DialogTitle>
            <DialogDescription>
              {kirimDetailRow ? `${kirimDetailRow.noPengiriman} — ${kirimDetailRow.supplier}` : ""}
            </DialogDescription>
          </DialogHeader>
          {kirimDetailLoading ? (
            <p className="py-6 text-center text-sm text-slate-500">Memuat detail...</p>
          ) : kirimDetailData ? (
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Tgl. Penerimaan</div>
                  <div>{formatDate(kirimDetailData.tanggalPengiriman ?? kirimDetailData.createdAt)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Nomor Pesanan</div>
                  <div>{kirimDetailData.pesanan?.noDokumen ?? kirimDetailRow?.pesananNo}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">No. Transaksi</div>
                  <div>{kirimDetailData.noTransaksi || "—"}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">No. Referensi Supplier</div>
                  <div>{kirimDetailData.noRefSupplier || "—"}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Gudang</div>
                  <div>{kirimDetailData.gudang || "—"}</div>
                </div>
              </div>
              <div>
                <div className="mb-2 text-xs font-medium text-slate-600">Detail Produk</div>
                <div className="max-h-48 overflow-auto rounded-lg border border-slate-100">
                  {kirimDetailData.items?.length ? (
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2 text-left">Produk</th>
                          <th className="px-3 py-2 text-right">Qty</th>
                          <th className="px-3 py-2 text-left">Satuan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {kirimDetailData.items.map((it) => (
                          <tr key={it.id} className="border-t border-slate-100">
                            <td className="px-3 py-2">{it.deskripsi}</td>
                            <td className="px-3 py-2 text-right">{formatKuantitas(it.kuantitas)}</td>
                            <td className="px-3 py-2">{it.unit}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="px-3 py-6 text-center text-slate-500">Tidak ada rincian produk</p>
                  )}
                </div>
                <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
                  Penerimaan tidak mencatat utang — utang baru terbentuk saat Faktur dibuat.
                </p>
              </div>
              <DetailMetadata pesan={kirimDetailData.pesan} memo={kirimDetailData.memo} lampiran={kirimDetailData.lampiran} />
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={() => { setKirimDetailRow(null); setKirimDetailData(null); }} className="w-full sm:w-auto">Tutup</Button>
                {kirimDetailRow && (
                  <Link href={`/keuangan/pembelian/pengiriman/${kirimDetailRow.id}`} className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>
                    Lihat halaman
                  </Link>
                )}
                {kirimDetailRow && (
                  <Link href={`/keuangan/pembelian/faktur/baru?dariPengiriman=${kirimDetailRow.id}`} className={cn(buttonVariants({}), "w-full sm:w-auto")}>
                    Buat Faktur
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">Gagal memuat detail</p>
          )}
        </DialogContent>
      </Dialog>

      <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
        <ClipboardList className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Alur: Permintaan → Penawaran → Pesanan Pembelian → Pengiriman (Penerimaan) → Faktur Pembelian → Utang → Pembayaran (Hutang & Piutang) → Kas & Bank → COA.
        Faktur dapat dibuat langsung tanpa melalui pesanan.
      </p>

      <ConfirmDeleteDialog
        open={!!deleteFaktur}
        onOpenChange={(v) => { if (!v) setDeleteFaktur(null); }}
        itemName={`faktur ${deleteFaktur?.noFaktur ?? ''}`}
        description={`Anda akan menghapus faktur ${deleteFaktur?.noFaktur ?? ''} dari ${deleteFaktur?.supplier ?? ''} sebesar ${formatRupiahDesimal(deleteFaktur?.total ?? 0)}.`}
        onConfirm={confirmDeleteFaktur}
      />
      <ConfirmDeleteDialog
        open={!!deleteDokumenBeli}
        onOpenChange={(v) => { if (!v) setDeleteDokumenBeli(null); }}
        itemName={`dokumen ${deleteDokumenBeli?.noDokumen ?? ''}`}
        description={`Anda akan menghapus ${deleteDokumenBeli?.noDokumen ?? ''} — ${deleteDokumenBeli?.pihak ?? ''}.`}
        onConfirm={confirmDeleteDokumenBeli}
      />
      <ConfirmDeleteDialog
        open={!!deleteKirimBeli}
        onOpenChange={(v) => { if (!v) setDeleteKirimBeli(null); }}
        itemName={`penerimaan ${deleteKirimBeli?.noPengiriman ?? ''}`}
        description={`Anda akan menghapus penerimaan ${deleteKirimBeli?.noPengiriman ?? ''}.`}
        warning="Tidak memengaruhi keuangan."
        onConfirm={confirmDeleteKirimBeli}
      />
    </div>
  );
}
