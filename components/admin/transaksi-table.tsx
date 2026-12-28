"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight, ChevronDown, Paperclip, X, Loader2, ArrowLeftRight, ArrowDownToLine, ArrowUpFromLine, Wallet, Eye } from "lucide-react";
import { formatRupiahDesimal } from "@/lib/format-keuangan";
import { kategoriByTipe, labelSumberDana, SUMBER_DANA_KEYS } from "@/lib/coa";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { BuktiTransaksiList, formatUkuranBukti, isGambarBukti } from "@/components/admin/bukti-transaksi-list";

type CoaOption = { kode: string; nama: string };

// Ambil COA dari database agar akun baru di Daftar Akun langsung bisa dipilih
// di dialog manual ini (fallback ke data statis bila API gagal).
function useCoaDbOptions() {
  const [pemasukan, setPemasukan] = useState<CoaOption[] | null>(null);
  const [pengeluaran, setPengeluaran] = useState<CoaOption[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [p, b] = await Promise.all([
          fetch("/api/keuangan/coa?kelompok=Pendapatan&isActive=true", { credentials: "include" }).then((r) =>
            r.ok ? r.json() : null
          ),
          fetch("/api/keuangan/coa?kelompok=Beban&isActive=true", { credentials: "include" }).then((r) =>
            r.ok ? r.json() : null
          ),
        ]);
        if (cancelled) return;
        if (p?.success && Array.isArray(p.data) && p.data.length > 0) {
          setPemasukan(
            p.data
              .filter((a: { isActive?: boolean }) => a.isActive !== false)
              .map((a: { kode: string; nama: string }) => ({ kode: a.kode, nama: a.nama }))
          );
        }
        if (b?.success && Array.isArray(b.data) && b.data.length > 0) {
          setPengeluaran(
            b.data
              .filter((a: { isActive?: boolean }) => a.isActive !== false)
              .map((a: { kode: string; nama: string }) => ({ kode: a.kode, nama: a.nama }))
          );
        }
      } catch {
        // fallback statis dipakai
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return { pemasukan, pengeluaran };
}

type Tipe = "PEMASUKAN" | "PENGELUARAN" | "TRANSFER";

export type TransaksiRow = {
  id: string;
  tanggal: string;
  tipe: Tipe;
  kategori: string;
  kodeAkun?: string | null;
  sumberDana?: string | null;
  sumberDanaTujuan?: string | null;
  noTransaksi?: string | null;
  jumlah: number;
  keterangan: string | null;
  deskripsi?: string | null;
  pihak?: string | null;
  tag?: string | null;
  admin: { nama: string };
  bukti?: BuktiItem[];
  buktiCount?: number;
};

type BuktiItem = {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
};

type PendingBukti = {
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
};

type FormValues = {
  tipe: Tipe;
  kategori: string;
  sumberDana: string;
  sumberDanaTujuan: string;
  jumlah: string;
  keterangan: string;
  deskripsi: string;
  tanggal: string;
};

const emptyForm: FormValues = {
  tipe: "PEMASUKAN",
  kategori: "Pendapatan Penjualan Hasil Kebun",
  sumberDana: "KAS",
  sumberDanaTujuan: "BANK",
  jumlah: "",
  keterangan: "",
  deskripsi: "",
  tanggal: "",
};

// Menu tombol "+ Tambah Transaksi": form Mekari (Transfer/Terima/Kirim/Setor Modal).
const TAMBAH_ITEMS = [
  {
    href: "/keuangan/kas/transfer",
    label: "Transfer Uang",
    desc: "Pindah dana antar Kas / Bank / Tabungan",
    Icon: ArrowLeftRight,
  },
  {
    href: "/keuangan/kas/terima",
    label: "Terima Uang",
    desc: "Catat uang masuk",
    Icon: ArrowDownToLine,
  },
  {
    href: "/keuangan/kas/kirim",
    label: "Kirim Uang",
    desc: "Catat uang keluar",
    Icon: ArrowUpFromLine,
  },
  {
    href: "/keuangan/kas/setor-modal",
    label: "Setor Modal",
    desc: "Tambahan modal pemilik (bukan pendapatan)",
    Icon: Wallet,
  },
];

function kategoriOptionsFor(tipe: Tipe, db?: { pemasukan: CoaOption[] | null; pengeluaran: CoaOption[] | null }) {
  if (tipe === "TRANSFER") return [];
  if (tipe === "PEMASUKAN" && db?.pemasukan && db.pemasukan.length > 0) return db.pemasukan;
  if (tipe === "PENGELUARAN" && db?.pengeluaran && db.pengeluaran.length > 0) return db.pengeluaran;
  return kategoriByTipe(tipe);
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("id-ID");
}

function formatDateInput(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`grid gap-1.5 ${className || ""}`}>
      <span className="text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

export type RingkasanTransaksi = {
  pemasukan: number;
  pengeluaran: number;
  saldo: number;
  perSumber?: { KAS: number; BANK: number; TABUNGAN: number };
};

type Summary = RingkasanTransaksi;

export function TransaksiTable({
  initialData,
  initialTotal,
  canDelete,
  startDate,
  endDate,
  isFiltered,
  onSummaryChange,
  onDataChange,
}: {
  initialData: TransaksiRow[];
  initialTotal: number;
  canDelete: boolean;
  startDate?: string;
  endDate?: string;
  isFiltered?: boolean;
  onSummaryChange?: (summary: Summary) => void;
  onDataChange?: () => void;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<TransaksiRow[]>(initialData);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [tipe, setTipe] = useState<"" | Tipe>("");
  const [sumberDana, setSumberDana] = useState<"" | (typeof SUMBER_DANA_KEYS)[number]>("");
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteRow, setDeleteRow] = useState<TransaksiRow | null>(null);
  const [detailRow, setDetailRow] = useState<TransaksiRow | null>(null);
  const [detailBukti, setDetailBukti] = useState<BuktiItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [editBukti, setEditBukti] = useState<BuktiItem[]>([]);
  const [editBuktiLoading, setEditBuktiLoading] = useState(false);
  const editBuktiRequestRef = useRef(0);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [rowsVersion, setRowsVersion] = useState(0);
  const [pendingBukti, setPendingBukti] = useState<PendingBukti[]>([]);
  const [pendingBuktiErrors, setPendingBuktiErrors] = useState<string[]>([]);
  const [uploadingBukti, setUploadingBukti] = useState(false);
  const buktiInputRef = useRef<HTMLInputElement>(null);
  const [aksiOpen, setAksiOpen] = useState(false);
  const aksiRef = useRef<HTMLDivElement>(null);
  const coaDb = useCoaDbOptions();
  const kategoriOptions = (t: Tipe) => kategoriOptionsFor(t, coaDb);

  useEffect(() => {
    if (!aksiOpen) return;
    const onDown = (e: PointerEvent) => {
      if (aksiRef.current && !aksiRef.current.contains(e.target as Node)) setAksiOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAksiOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [aksiOpen]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  // Jaga callback tetap stabil agar tidak memicu refetch
  const onSummaryChangeRef = useRef(onSummaryChange);
  useEffect(() => {
    onSummaryChangeRef.current = onSummaryChange;
  }, [onSummaryChange]);

  // Kembali ke halaman 1 ketika periode filter berubah
  const dateRange = `${startDate}|${endDate}`;
  const [prevDateRange, setPrevDateRange] = useState(dateRange);
  if (prevDateRange !== dateRange) {
    setPrevDateRange(dateRange);
    setPage(1);
  }

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (tipe) params.set("tipe", tipe);
    if (sumberDana) params.set("sumberDana", sumberDana);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    let cancelled = false;
    fetch(`/api/keuangan?${params.toString()}`)
      .then((res) => res.json())
      .then((result) => {
        if (cancelled) return;
        if (result.success) {
          setRows(
            (result.data.data ?? []).map((row: TransaksiRow & { _count?: { bukti: number } }) => ({
              ...row,
              buktiCount: row._count?.bukti ?? row.buktiCount ?? 0,
            }))
          );
          setTotal(result.data.pagination.total);
          onSummaryChangeRef.current?.(result.data.summary);
        }
      })
      .catch(() => {
        if (!cancelled) setMessage("Gagal memuat transaksi");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, limit, tipe, sumberDana, startDate, endDate, rowsVersion]);

  const goToPage = (next: number) => {
    setLoading(true);
    setPage(next);
  };

  const changeTipe = (next: "" | Tipe) => {
    setLoading(true);
    setPage(1);
    setTipe(next);
  };

  const changeSumberDana = (next: "" | (typeof SUMBER_DANA_KEYS)[number]) => {
    setLoading(true);
    setPage(1);
    setSumberDana(next);
  };

  const updateForm = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openEdit = (row: TransaksiRow) => {
    setEditingId(row.id);
    setForm({
      tipe: row.tipe,
      kategori: row.kategori,
      sumberDana: (SUMBER_DANA_KEYS as string[]).includes(row.sumberDana ?? "")
        ? (row.sumberDana as (typeof SUMBER_DANA_KEYS)[number])
        : "KAS",
      sumberDanaTujuan: (SUMBER_DANA_KEYS as string[]).includes(row.sumberDanaTujuan ?? "")
        ? (row.sumberDanaTujuan as (typeof SUMBER_DANA_KEYS)[number])
        : "BANK",
      jumlah: String(row.jumlah),
      keterangan: row.keterangan ?? "",
      deskripsi: row.deskripsi ?? "",
      tanggal: formatDateInput(row.tanggal),
    });
    setMessage("");
    setPendingBukti([]);
    setPendingBuktiErrors([]);
    setEditBukti(row.bukti ?? []);
    setEditBuktiLoading(true);
    const requestId = ++editBuktiRequestRef.current;
    setDialogOpen(true);
    fetch(`/api/keuangan/${encodeURIComponent(row.id)}`, { credentials: "include" })
      .then((res) => res.json())
      .then((result) => {
        if (requestId !== editBuktiRequestRef.current) return;
        if (result.success) setEditBukti((result.data?.bukti ?? []) as BuktiItem[]);
      })
      .catch(() => {
        // tetap pakai bukti dari daftar bila detail gagal dimuat
      })
      .finally(() => {
        if (requestId === editBuktiRequestRef.current) setEditBuktiLoading(false);
      });
  };

  const handleBuktiFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || uploadingBukti) return;
    setUploadingBukti(true);
    setPendingBuktiErrors([]);
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append("files", file));
    try {
      const res = await fetch("/api/keuangan/bukti", { method: "POST", body: formData });
      const result = await res.json().catch(() => ({ message: "Gagal upload bukti" }));
      if (result.success) {
        const uploaded = (result.data?.items ?? []) as PendingBukti[];
        const failed = (result.data?.errors ?? []) as { fileName?: string; message?: string }[];
        if (uploaded.length > 0) {
          setPendingBukti((current) => [...current, ...uploaded]);
        }
        if (failed.length > 0) {
          setPendingBuktiErrors((current) => [
            ...current,
            ...failed.map((e) => e.message || e.fileName || "File ditolak"),
          ]);
        } else if (uploaded.length === 0) {
          setPendingBuktiErrors((current) => [...current, "Tidak ada file yang berhasil ditambahkan"]);
        }
      } else {
        setPendingBuktiErrors((current) => [...current, result.message || "Gagal upload bukti"]);
      }
    } catch {
      setPendingBuktiErrors((current) => [...current, "Gagal upload bukti"]);
    } finally {
      setUploadingBukti(false);
      if (buktiInputRef.current) buktiInputRef.current.value = "";
    }
  };

  const removePendingBukti = (index: number) => {
    setPendingBukti((current) => current.filter((_, i) => i !== index));
  };

  const saveTransaksi = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const payload = {
      tipe: form.tipe,
      kategori: form.kategori.trim(),
      sumberDana: form.sumberDana,
      ...(form.tipe === "TRANSFER" && form.sumberDanaTujuan
        ? { sumberDanaTujuan: form.sumberDanaTujuan }
        : {}),
      jumlah: Number(form.jumlah),
      keterangan: form.keterangan.trim(),
      deskripsi: form.deskripsi.trim(),
      tanggal: form.tanggal || undefined,
      ...(pendingBukti.length > 0 ? { bukti: pendingBukti } : {}),
    };

    try {
      const url = editingId ? `/api/keuangan/${encodeURIComponent(editingId)}` : "/api/keuangan";
      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({ message: "Gagal menyimpan transaksi" }));
      if (!response.ok) throw new Error(result.message || "Gagal menyimpan transaksi");
      setDialogOpen(false);
      setMessage(editingId ? "Transaksi berhasil diperbarui" : "Transaksi berhasil ditambahkan");
      setLoading(true);
      setPage(1);
      setRowsVersion((v) => v + 1);
      onDataChange?.();
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal menyimpan transaksi");
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (row: TransaksiRow) => {
    setDetailRow(row);
    setDetailBukti([]);
    setDetailError("");
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/keuangan/${encodeURIComponent(row.id)}`, { credentials: "include" });
      const result = await res.json().catch(() => ({ message: "Gagal memuat detail transaksi" }));
      if (!res.ok) throw new Error(result.message || "Gagal memuat detail transaksi");
      setDetailBukti((result.data?.bukti ?? []) as BuktiItem[]);
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : "Gagal memuat detail transaksi");
    } finally {
      setDetailLoading(false);
    }
  };

  const deleteTransaksi = async (row: TransaksiRow) => {
    setDeleteRow(row);
  };

  return (
    <>
      <Card className="border-slate-200">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm">Transaksi Kas</CardTitle>
            <p className="mt-1 text-xs text-slate-500">{total} entri</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={tipe}
              onChange={(event) => changeTipe(event.target.value as "" | Tipe)}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-600 outline-none focus:border-slate-300"
            >
              <option value="">Semua Tipe</option>
              <option value="PEMASUKAN">PEMASUKAN</option>
              <option value="PENGELUARAN">PENGELUARAN</option>
            </select>
            <select
              value={sumberDana}
              onChange={(event) => changeSumberDana(event.target.value as typeof sumberDana)}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-600 outline-none focus:border-slate-300"
            >
              <option value="">Semua Sumber Dana</option>
              {SUMBER_DANA_KEYS.map((key) => (
                <option key={key} value={key}>
                  {labelSumberDana(key)}
                </option>
              ))}
            </select>
            <div ref={aksiRef} className="relative">
              <Button size="sm" onClick={() => setAksiOpen((v) => !v)} aria-haspopup="menu" aria-expanded={aksiOpen}>
                <Plus className="h-3 w-3" /> Tambah Transaksi
                <ChevronDown className={`h-3 w-3 transition-transform ${aksiOpen ? "rotate-180" : ""}`} />
              </Button>
              {aksiOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
                >
                  {TAMBAH_ITEMS.map(({ href, label, desc, Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      role="menuitem"
                      onClick={() => setAksiOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-medium text-slate-900">{label}</span>
                        <span className="block text-xs text-slate-500">{desc}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Mobile cards */}
          <div className="grid gap-3 p-3 md:hidden">
            {rows.length === 0 && !loading ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                {isFiltered ? "Tidak ada transaksi pada periode ini" : "Belum ada transaksi"}
              </div>
            ) : (
              rows.map((row) => (
                <div key={row.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{row.kodeAkun ? `${row.kodeAkun} - ` : ""}{row.kategori}</div>
                      <div className="text-xs text-slate-500">{formatDate(row.tanggal)} • {row.noTransaksi || "—"}</div>
                    </div>
                    <Badge variant={row.tipe === "PEMASUKAN" ? "sehat" : row.tipe === "PENGELUARAN" ? "destructive" : "info"} className="text-xs shrink-0">{row.tipe}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-slate-50 px-3 py-2"><div className="text-xs text-slate-500">Jumlah</div><div className="font-semibold">{formatRupiahDesimal(row.jumlah)}</div></div>
                    <div className="rounded-lg bg-slate-50 px-3 py-2"><div className="text-xs text-slate-500">Sumber Dana</div><div className="font-medium truncate">{row.tipe === "TRANSFER" && row.sumberDanaTujuan ? `${labelSumberDana(row.sumberDana)} → ${labelSumberDana(row.sumberDanaTujuan)}` : labelSumberDana(row.sumberDana)}</div></div>
                  </div>
                  <div className="text-xs text-slate-500 truncate">{row.admin.nama}</div>
                  {(row.pihak || row.tag || row.keterangan || row.deskripsi) && (
                    <div className="space-y-1 text-xs text-slate-500">
                      {row.pihak && <div className="truncate"><span className="text-slate-400">Pihak:</span> {row.pihak}</div>}
                      {row.tag && <div className="truncate"><span className="text-slate-400">Tag:</span> {row.tag}</div>}
                      {row.keterangan && <div className="line-clamp-2"><span className="text-slate-400">Keterangan:</span> {row.keterangan}</div>}
                      {row.deskripsi && <div className="line-clamp-2"><span className="text-slate-400">Deskripsi:</span> {row.deskripsi}</div>}
                    </div>
                  )}
                  {row.bukti && row.bukti.length > 0 && (
                    <div>
                      <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">Bukti</div>
                      <BuktiTransaksiList items={row.bukti} compact />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button variant="ghost" size="sm" className="flex-1 rounded-full h-9 cursor-pointer" onClick={() => openDetail(row)}><Eye className="h-3.5 w-3.5" /> Detail</Button>
                    <Button variant="ghost" size="sm" className="flex-1 rounded-full h-9 cursor-pointer" onClick={() => openEdit(row)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                    {canDelete && (
                      <Button variant="destructive" size="sm" className="flex-1 rounded-full h-9 cursor-pointer" onClick={() => deleteTransaksi(row)}><Trash2 className="h-3.5 w-3.5" /> Hapus</Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <div className="min-w-[860px]">
              <Table>
                <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>No Transaksi</TableHead>
                  <TableHead>Tipe</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Jumlah</TableHead>
                  <TableHead>Sumber Dana</TableHead>
                  <TableHead>Keterangan</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && !loading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="py-8 text-center text-slate-500">
                      {isFiltered ? "Tidak ada transaksi pada periode ini" : "Belum ada transaksi"}
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="text-xs text-slate-500">{formatDate(row.tanggal)}</TableCell>
                      <TableCell className="text-xs text-slate-500">{row.noTransaksi || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={row.tipe === "PEMASUKAN" ? "sehat" : row.tipe === "PENGELUARAN" ? "destructive" : "info"} className="text-xs">
                          {row.tipe}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-slate-700">{row.kodeAkun ? `${row.kodeAkun} - ` : ""}{row.kategori}</TableCell>
                      <TableCell className="text-sm font-medium tracking-tight">
                        {formatRupiahDesimal(row.jumlah)}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {row.tipe === "TRANSFER" && row.sumberDanaTujuan
                          ? `${labelSumberDana(row.sumberDana)} → ${labelSumberDana(row.sumberDanaTujuan)}`
                          : labelSumberDana(row.sumberDana)}
                      </TableCell>
                      <TableCell className="max-w-[260px] text-xs text-slate-500">
                        <div className="space-y-0.5">
                          {row.keterangan && (
                            <div className="line-clamp-2" title={row.keterangan}>
                              <span className="text-slate-400">Keterangan:</span> {row.keterangan}
                            </div>
                          )}
                          {row.deskripsi && (
                            <div className="line-clamp-2" title={row.deskripsi}>
                              <span className="text-slate-400">Deskripsi:</span> {row.deskripsi}
                            </div>
                          )}
                          {!row.keterangan && !row.deskripsi && (
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              <Paperclip className="h-2.5 w-2.5" />
                              {(row.buktiCount ?? row.bukti?.length ?? 0) > 0
                                ? `${row.buktiCount ?? row.bukti?.length} bukti`
                                : "-"}
                            </span>
                          )}
                        </div>
                        {row.bukti && row.bukti.length > 0 ? (
                          <BuktiTransaksiList items={row.bukti} compact className="mt-1.5" />
                        ) : (row.buktiCount ?? 0) > 0 ? (
                          <span className="mt-1.5 inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600" title={row.buktiCount + " bukti"}>
                            <Paperclip className="h-2.5 w-2.5" /> {row.buktiCount}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">{row.admin.nama}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-7 w-7 rounded-full" title="Lihat detail" onClick={() => openDetail(row)}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 rounded-full" title="Edit transaksi" onClick={() => openEdit(row)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          {canDelete && (
                            <Button
                              variant="destructive"
                              size="sm"
                              className="h-7 w-7 rounded-full"
                              onClick={() => deleteTransaksi(row)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </div>
          </div>
        </CardContent>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
          <span className="text-xs text-slate-500">
            Halaman {page} / {totalPages}
          </span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => goToPage(page - 1)}>
              <ChevronLeft className="h-3.5 w-3.5" /> Sebelumnya
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages || loading} onClick={() => goToPage(page + 1)}>
              Berikutnya <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setMessage("");
            editBuktiRequestRef.current++;
            setEditBukti([]);
            setEditBuktiLoading(false);
          }
        }}
      >
        <DialogContent onClose={() => setDialogOpen(false)} className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Transaksi</DialogTitle>
            <DialogDescription>Catat pemasukan atau pengeluaran kas PT Bumi Surya Farm.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveTransaksi} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tipe">
                <Select
                  value={form.tipe}
                  onChange={(event) => {
                    const nextTipe = event.target.value as Tipe;
                    const stillValid = kategoriOptions(nextTipe).some((a) => a.nama === form.kategori);
                    updateForm("tipe", nextTipe);
                    if (!stillValid) {
                      updateForm(
                        "kategori",
                        nextTipe === "PEMASUKAN"
                          ? "Pendapatan Penjualan Hasil Kebun"
                          : nextTipe === "TRANSFER"
                          ? "Transfer Antar Kas/Bank"
                          : "Beban Upah dan Gaji Pekerja"
                      );
                    }
                  }}
                >
                  <option value="PEMASUKAN">PEMASUKAN</option>
                  <option value="PENGELUARAN">PENGELUARAN</option>
                  <option value="TRANSFER">TRANSFER</option>
                </Select>
              </Field>
              <Field label="Kategori">
                <div className="grid gap-1">
                  <Select
                    value={form.kategori}
                    onChange={(event) => updateForm("kategori", event.target.value)}
                  >
                      {kategoriOptions(form.tipe).map((item) => (
                        <option key={item.kode} value={item.nama}>
                          {item.kode} - {item.nama}
                        </option>
                      ))}
                    {form.kategori &&
                      !kategoriOptions(form.tipe).some((item) => item.nama === form.kategori) && (
                        <option value={form.kategori}>Kategori lama: {form.kategori}</option>
                      )}
                  </Select>
                  {(() => {
                    const akun = kategoriOptions(form.tipe).find((a) => a.nama === form.kategori);
                    return akun ? (
                      <span className="text-xs text-slate-500">Kode akun: {akun.kode}</span>
                    ) : null;
                  })()}
                </div>
              </Field>
              <Field label="Sumber Dana">
                <Select
                  value={form.sumberDana}
                  onChange={(event) => updateForm("sumberDana", event.target.value)}
                >
                  {SUMBER_DANA_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {labelSumberDana(key)}
                    </option>
                  ))}
                </Select>
              </Field>
              {form.tipe === "TRANSFER" && (
                <Field label="Setor Ke (Tujuan)">
                  <Select
                    value={form.sumberDanaTujuan}
                    onChange={(event) => updateForm("sumberDanaTujuan", event.target.value)}
                  >
                    {SUMBER_DANA_KEYS.filter((key) => key !== form.sumberDana).map((key) => (
                      <option key={key} value={key}>
                        {labelSumberDana(key)}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              <Field label="Jumlah (Rp)">
                <Input
                  type="number"
                  min="1000"
                  step="any"
                  inputMode="decimal"
                  value={form.jumlah}
                  onChange={(event) => updateForm("jumlah", event.target.value)}
                  placeholder="3500000"
                  required
                />
              </Field>
              <Field label="Tanggal">
                <Input type="date" value={form.tanggal} onChange={(event) => updateForm("tanggal", event.target.value)} />
              </Field>
              <Field label="Keterangan" className="sm:col-span-2">
                <Textarea value={form.keterangan} onChange={(event) => updateForm("keterangan", event.target.value)} placeholder="Opsional" />
              </Field>
              <Field label="Deskripsi" className="sm:col-span-2">
                <Textarea value={form.deskripsi} onChange={(event) => updateForm("deskripsi", event.target.value)} placeholder="Opsional" />
              </Field>
              <div className="sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">Bukti Transaksi (Opsional)</span>
                <input
                  ref={buktiInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(event) => handleBuktiFiles(event.target.files)}
                />
                {editBuktiLoading ? (
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memuat bukti...
                  </div>
                ) : editBukti.length > 0 ? (
                  <div className="mt-2">
                    <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">Bukti tersimpan</div>
                    <BuktiTransaksiList items={editBukti} />
                  </div>
                ) : null}
                {pendingBukti.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {pendingBukti.map((item, index) => (
                      <li
                        key={`${item.fileName}-${index}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2 text-xs text-slate-600">
                          {isGambarBukti(item.fileType) ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.fileUrl}
                              alt={item.fileName}
                              className="h-9 w-9 shrink-0 rounded object-cover"
                            />
                          ) : (
                            <Paperclip className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          )}
                          <div className="min-w-0">
                            <div className="truncate">{item.fileName}</div>
                            {item.fileSize > 0 && (
                              <div className="text-[10px] text-slate-400">{formatUkuranBukti(item.fileSize)}</div>
                            )}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 shrink-0 rounded-full p-0 text-slate-500 hover:text-red-600"
                          onClick={() => removePendingBukti(index)}
                          title="Hapus dari daftar"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                {pendingBuktiErrors.length > 0 && (
                  <div className="mt-2 rounded-md bg-red-50 p-2 text-xs text-red-600">
                    <ul className="list-disc space-y-0.5 pl-4">
                      {pendingBuktiErrors.map((error) => (
                        <li key={error}>{error}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  disabled={uploadingBukti}
                  onClick={() => buktiInputRef.current?.click()}
                >
                  {uploadingBukti ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Paperclip className="h-3.5 w-3.5" />
                  )}
                  {uploadingBukti ? "Mengupload..." : "+ Tambah Bukti"}
                </Button>
              </div>
            </div>
            {message && <p className="text-sm text-red-600">{message}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambah Transaksi"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(detailRow)}
        onOpenChange={(open) => {
          if (!open) {
            setDetailRow(null);
            setDetailBukti([]);
            setDetailError("");
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detail Transaksi</DialogTitle>
            <DialogDescription>
              {detailRow ? (detailRow.noTransaksi || detailRow.id) + " - " + detailRow.admin.nama : ""}
            </DialogDescription>
          </DialogHeader>
          {detailRow && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><div className="text-xs text-slate-500">Tanggal</div><div>{formatDate(detailRow.tanggal)}</div></div>
                <div><div className="text-xs text-slate-500">Tipe</div><div>{detailRow.tipe}</div></div>
                <div><div className="text-xs text-slate-500">Kategori</div><div>{detailRow.kodeAkun ? detailRow.kodeAkun + " - " : ""}{detailRow.kategori}</div></div>
                <div><div className="text-xs text-slate-500">Jumlah</div><div className="font-semibold">{formatRupiahDesimal(detailRow.jumlah)}</div></div>
                <div><div className="text-xs text-slate-500">Sumber Dana</div><div>{detailRow.tipe === "TRANSFER" && detailRow.sumberDanaTujuan ? labelSumberDana(detailRow.sumberDana) + " > " + labelSumberDana(detailRow.sumberDanaTujuan) : labelSumberDana(detailRow.sumberDana)}</div></div>
                <div><div className="text-xs text-slate-500">Pihak</div><div>{detailRow.pihak || "-"}</div></div>
                <div><div className="text-xs text-slate-500">Tag</div><div>{detailRow.tag || "-"}</div></div>
                <div><div className="text-xs text-slate-500">Admin</div><div>{detailRow.admin.nama}</div></div>
              </div>
              <div><div className="text-xs text-slate-500">Keterangan</div><div className="whitespace-pre-line text-slate-700">{detailRow.keterangan || "-"}</div></div>
              <div><div className="text-xs text-slate-500">Deskripsi</div><div className="whitespace-pre-line text-slate-700">{detailRow.deskripsi || "-"}</div></div>
              <div>
                <div className="mb-1 text-xs text-slate-500">Bukti Transaksi</div>
                {detailLoading ? (
                  <div className="flex items-center gap-2 text-xs text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Memuat bukti...</div>
                ) : detailError ? (
                  <p className="text-xs text-red-600">{detailError}</p>
                ) : detailBukti.length === 0 ? (
                  <p className="text-xs text-slate-500">Tidak ada bukti.</p>
                ) : (
                  <BuktiTransaksiList items={detailBukti} />
                )}
              </div>
              <div className="flex justify-end">
                <Button type="button" variant="outline" onClick={() => setDetailRow(null)}>Tutup</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteRow}
        onOpenChange={(v) => { if (!v) setDeleteRow(null); }}
        itemName={`transaksi ${deleteRow?.kategori || ""}`}
        description={`Anda akan menghapus transaksi ${deleteRow?.kategori} sebesar Rp ${deleteRow ? formatRupiahDesimal(deleteRow.jumlah) : ""}.`}
        warning="Tindakan ini tidak dapat dibatalkan."
        onConfirm={async () => {
          if (!deleteRow) return;
          setMessage("");
          const response = await fetch(`/api/keuangan/${encodeURIComponent(deleteRow.id)}`, { method: "DELETE" });
          const result = await response.json().catch(() => ({ message: "Gagal menghapus transaksi" }));
          if (!response.ok) throw new Error(result.message || "Gagal menghapus transaksi");
          setMessage("Transaksi berhasil dihapus");
          onDataChange?.();
          if (rows.length === 1 && page > 1) goToPage(page - 1);
          else {
            setLoading(true);
            setRowsVersion((v) => v + 1);
            router.refresh();
          }
          setDeleteRow(null);
        }}
      />
    </>
  );
}