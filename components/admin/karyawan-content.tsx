"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Plus, Search, Users, UserPlus, RefreshCw, Pencil, Trash2 } from "lucide-react";
import { formatRupiahDesimal } from "@/lib/format-keuangan";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { KaryawanFormDialog, type KaryawanFormValue } from "@/components/admin/karyawan-form-dialog";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { useFeedback } from "@/components/ui/feedback-provider";

type KaryawanRow = {
  id: string;
  nama: string;
  kodeKaryawan: string | null;
  jabatan: string | null;
  statusKerja: string | null;
  lokasiKerja: string | null;
  tanggalMasuk: string | null;
  gajiPokok: number | null;
  email: string | null;
  noHp: string | null;
  noTelepon: string | null;
  alamat: string | null;
  catatan: string | null;
  tanggalLahir: string | null;
  jenisKelamin: string | null;
};

type PelamarMagangRow = {
  id: string;
  nama: string;
  email: string;
  wa: string;
  status: string;
  createdAt: string;
  lowongan: { judul: string; divisi: string } | null;
  cvUrl: string;
};

const STATUS_KERJA_LABEL: Record<string, string> = {
  TETAP: "Tetap",
  TIDAK_TETAP: "Tidak Tetap",
  PENDUKUNG: "Pendukung",
};

const STATUS_KERJA_BADGE: Record<string, "sehat" | "perhatian" | "secondary"> = {
  TETAP: "sehat",
  TIDAK_TETAP: "perhatian",
  PENDUKUNG: "secondary",
};

const PELAMAR_STATUS_BADGE: Record<string, "sehat" | "info" | "warning" | "secondary"> = {
  BARU: "info",
  SELEKSI: "info",
  INTERVIEW: "warning",
  DITERIMA: "sehat",
  DITOLAK: "secondary",
};

function dash(value: string | null) {
  return value && value.trim() !== "" ? value : "—";
}

function formatTanggal(value: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return format(d, "d MMM yyyy", { locale: id });
}

function statusKerjaLabel(value: string | null) {
  if (!value) return "—";
  return STATUS_KERJA_LABEL[value] ?? value.replaceAll("_", " ");
}

export function KaryawanContent({
  karyawan,
  pelamarMagang,
  canManage = false,
}: {
  karyawan: KaryawanRow[];
  pelamarMagang: PelamarMagangRow[];
  canManage?: boolean;
}) {
  const { notify } = useFeedback();
  const router = useRouter();
  const [tab, setTab] = useState<"KARYAWAN" | "PELAMAR_MAGANG">("KARYAWAN");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"nama" | "terbaru" | "kode">("nama");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<KaryawanRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KaryawanRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/kontak/${encodeURIComponent(deleteTarget.id)}`, { method: "DELETE" });
      const result = await res.json().catch(() => ({ message: "Gagal menghapus karyawan" }));
      if (!res.ok) throw new Error(result.message || "Gagal menghapus karyawan");
      notify(result.message || "Karyawan berhasil dihapus", "success");
      setDeleteTarget(null);
      router.refresh();
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Gagal menghapus karyawan");
    } finally {
      setDeleting(false);
    }
  };

  // Filter pelamar magang yang BELUM di-sync ke Kontak (status DITERIMA tapi belum ada di Kontak)
  const pelamarBelumSync = useMemo(() => {
    return pelamarMagang.filter((p) => p.status === "DITERIMA");
  }, [pelamarMagang]);

  const karyawanFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return karyawan.filter((k) => {
      if (q) {
        const hay = `${k.nama} ${k.kodeKaryawan ?? ""} ${k.jabatan ?? ""} ${k.lokasiKerja ?? ""} ${k.email ?? ""} ${k.noHp ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sort === "nama") return a.nama.localeCompare(b.nama, "id");
      if (sort === "kode") return (a.kodeKaryawan ?? "").localeCompare(b.kodeKaryawan ?? "", "id");
      return new Date(b.tanggalMasuk ?? "").getTime() - new Date(a.tanggalMasuk ?? "").getTime();
    });
  }, [karyawan, search, sort]);

  const pelamarFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pelamarBelumSync.filter((p) => {
      if (q) {
        const hay = `${p.nama} ${p.email} ${p.wa} ${p.lowongan?.judul ?? ""} ${p.lowongan?.divisi ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [pelamarBelumSync, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 flex items-center gap-2">
            <Users className="h-5 w-5" /> Kelola Karyawan
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {tab === "KARYAWAN"
              ? "Data karyawan terdaftar di master Kontak (sinkron dari pelamar magang yang diterima)."
              : "Pelamar magang status DITERIMA yang belum tersinkron ke master Kontak."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab === "KARYAWAN" && canManage && (
            <Button
              type="button"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="w-fit"
            >
              <Plus className="h-4 w-4" /> Tambah Karyawan
            </Button>
          )}
          {tab === "PELAMAR_MAGANG" && pelamarBelumSync.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => window.location.reload()}
              className="w-fit cursor-pointer"
              title="Refresh data dari server"
            >
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
          )}
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-full bg-slate-100 p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => { setTab("KARYAWAN"); setSearch(""); }}
          className={`rounded-full px-4 py-1.5 transition-colors cursor-pointer ${
            tab === "KARYAWAN" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          Karyawan · {karyawan.length}
        </button>
        <button
          type="button"
          onClick={() => { setTab("PELAMAR_MAGANG"); setSearch(""); }}
          className={`rounded-full px-4 py-1.5 transition-colors cursor-pointer ${
            tab === "PELAMAR_MAGANG" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <UserPlus className="h-3.5 w-3.5 inline" /> Pelamar Magang · {pelamarBelumSync.length}
          {pelamarBelumSync.length > 0 && (
            <span className="ml-1.5 rounded-full bg-red-500 px-1.5 py-0.5 text-xs font-bold text-white">
              Perlu Sync
            </span>
          )}
        </button>
      </div>

      {/* Search & Sort */}
      <Card className="border-slate-200">
        <CardContent className="p-4">
          <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
            <div className="relative sm:max-w-xs sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === "KARYAWAN" ? "Cari karyawan (nama, kode, jabatan, lokasi...)" : "Cari pelamar magang (nama, email, WA, lowongan...)"}
                aria-label="Cari"
                className="pl-9 pr-9"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  title="Bersihkan pencarian"
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                >
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              )}
            </div>
            <Select value={sort} onChange={(e) => setSort(e.target.value as "nama" | "terbaru" | "kode")} className="sm:max-w-56" aria-label="Urutkan">
              <option value="nama">Nama A–Z</option>
              {tab === "KARYAWAN" && <option value="kode">Kode Karyawan</option>}
              <option value="terbaru">Terbaru</option>
            </Select>
          </div>

          {/* Karyawan Table */}
          {tab === "KARYAWAN" && (
            <div className="min-w-0">
              {/* Mobile cards */}
              <div className="grid gap-3 p-3 md:hidden">
                {karyawanFiltered.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                    <Users className="mx-auto h-11 w-11 text-slate-300" />
                    <p className="mt-3 text-sm font-medium text-slate-500">
                      {karyawan.length > 0 ? "Tidak ada karyawan yang cocok dengan filter" : "Belum ada karyawan."}
                    </p>
                  </div>
                ) : (
                  karyawanFiltered.map((k) => (
                    <div key={k.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-slate-900">{dash(k.kodeKaryawan)}</div>
                        <Link href={`/keuangan/kontak/${k.id}`} className="text-sm font-medium text-slate-900 underline decoration-dotted hover:text-green-700">
                          {k.nama}
                        </Link>
                        <div className="text-xs text-slate-500">{dash(k.jabatan)} • {statusKerjaLabel(k.statusKerja)}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                          <div className="text-xs text-slate-500">Lokasi</div>
                          <div className="font-medium truncate">{dash(k.lokasiKerja)}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                          <div className="text-xs text-slate-500">Masuk</div>
                          <div className="font-medium">{formatTanggal(k.tanggalMasuk)}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2 col-span-2">
                          <div className="text-xs text-slate-500">Kontak</div>
                          <div className="font-medium truncate">{dash(k.noHp)} • {dash(k.email)}</div>
                        </div>
                        <div className="rounded-lg bg-emerald-50 border border-emerald-100 px-3 py-2 col-span-2">
                          <div className="text-xs text-emerald-700">Gaji Pokok</div>
                          <div className="font-semibold text-emerald-900">{k.gajiPokok == null ? "—" : formatRupiahDesimal(k.gajiPokok)}</div>
                        </div>
                      </div>
                      {canManage && (
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => {
                              setEditing(k);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="flex-1 border-red-200 text-red-700 hover:bg-red-50"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(k);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Hapus
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <div className="min-w-[1000px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Nama</TableHead>
                        <TableHead>Jabatan</TableHead>
                        <TableHead>Status Pekerja</TableHead>
                        <TableHead>Lokasi</TableHead>
                        <TableHead>Telepon</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Tanggal Masuk</TableHead>
                        <TableHead className="text-right">Gaji Pokok</TableHead>
                        {canManage && <TableHead className="text-right">Aksi</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {karyawanFiltered.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={canManage ? 10 : 9} className="py-8">
                            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                              <Users className="mx-auto h-11 w-11 text-slate-300" />
                              <p className="mt-3 text-sm font-medium text-slate-500">
                                {karyawan.length > 0 ? "Tidak ada karyawan yang cocok dengan filter" : "Belum ada karyawan."}
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        karyawanFiltered.map((k) => (
                          <TableRow key={k.id}>
                            <TableCell className="font-mono text-xs whitespace-nowrap">{dash(k.kodeKaryawan)}</TableCell>
                            <TableCell>
                              <Link href={`/keuangan/kontak/${k.id}`} className="text-sm font-medium text-slate-900 underline decoration-dotted hover:text-green-700">
                                {k.nama}
                              </Link>
                            </TableCell>
                            <TableCell className="text-sm max-w-[160px] truncate" title={k.jabatan ?? ""}>{dash(k.jabatan)}</TableCell>
                            <TableCell>
                              <Badge variant={STATUS_KERJA_BADGE[k.statusKerja ?? ""] ?? "secondary"}>
                                {statusKerjaLabel(k.statusKerja)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm whitespace-nowrap">{dash(k.lokasiKerja)}</TableCell>
                            <TableCell className="text-sm whitespace-nowrap">{dash(k.noHp)}</TableCell>
                            <TableCell className="text-sm max-w-[180px] truncate" title={k.email ?? ""}>{dash(k.email)}</TableCell>
                            <TableCell className="text-sm whitespace-nowrap">{formatTanggal(k.tanggalMasuk)}</TableCell>
                            <TableCell className="text-right text-sm font-semibold whitespace-nowrap">
                              {k.gajiPokok == null ? <span className="font-normal text-slate-500">—</span> : formatRupiahDesimal(k.gajiPokok)}
                            </TableCell>
                            {canManage && (
                              <TableCell>
                                <div className="flex justify-end gap-1">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 px-2"
                                    title="Edit karyawan"
                                    onClick={() => {
                                      setEditing(k);
                                      setFormOpen(true);
                                    }}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 px-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                                    title="Hapus karyawan"
                                    onClick={() => {
                                      setDeleteError("");
                                      setDeleteTarget(k);
                                    }}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </TableCell>
                            )}
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          )}

          {/* Pelamar Magang Table */}
          {tab === "PELAMAR_MAGANG" && (
            <div className="min-w-0">
              {/* Mobile cards */}
              <div className="grid gap-3 p-3 md:hidden">
                {pelamarFiltered.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                    <UserPlus className="mx-auto h-11 w-11 text-slate-300" />
                    <p className="mt-3 text-sm font-medium text-slate-500">
                      {pelamarBelumSync.length > 0 ? "Tidak ada pelamar yang cocok dengan filter" : "Tidak ada pelamar magang yang perlu disinkronkan."}
                    </p>
                    {pelamarBelumSync.length === 0 && (
                      <p className="mt-1 text-xs text-slate-500">Semua pelamar magang DITERIMA sudah tersinkron ke master Kontak.</p>
                    )}
                  </div>
                ) : (
                  pelamarFiltered.map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{p.nama}</span>
                            <Badge variant={PELAMAR_STATUS_BADGE[p.status] ?? "secondary"}>{p.status}</Badge>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-500">{p.lowongan?.judul ?? "—"} • {p.lowongan?.divisi ?? "—"}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                          <div className="text-xs text-slate-500">Email</div>
                          <div className="font-medium truncate">{dash(p.email)}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                          <div className="text-xs text-slate-500">WhatsApp</div>
                          <div className="font-medium">{dash(p.wa)}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2 col-span-2">
                          <div className="text-xs text-slate-500">Tanggal Daftar</div>
                          <div className="font-medium">{formatTanggal(p.createdAt)}</div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <a href={p.cvUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                          <Button variant="outline" size="sm" className="rounded-full w-full cursor-pointer">
                            Lihat CV
                          </Button>
                        </a>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full bg-green-700 text-white hover:bg-green-800 cursor-pointer flex-1"
                          onClick={() =>
                            notify(
                              "Pelamar berstatus DITERIMA akan tersinkron ke Kontak saat status diubah di halaman Karir.",
                              "info"
                            )
                          }
                        >
                          Sync ke Kontak
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <div className="min-w-[900px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nama</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Lowongan</TableHead>
                        <TableHead>Divisi</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>WhatsApp</TableHead>
                        <TableHead>Tanggal Daftar</TableHead>
                        <TableHead>CV</TableHead>
                        <TableHead>Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pelamarFiltered.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={9} className="py-8">
                            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                              <UserPlus className="mx-auto h-11 w-11 text-slate-300" />
                              <p className="mt-3 text-sm font-medium text-slate-500">
                                {pelamarBelumSync.length > 0 ? "Tidak ada pelamar yang cocok dengan filter" : "Tidak ada pelamar magang yang perlu disinkronkan."}
                              </p>
                              {pelamarBelumSync.length === 0 && (
                                <p className="mt-1 text-xs text-slate-500">Semua pelamar magang DITERIMA sudah tersinkron ke master Kontak.</p>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        pelamarFiltered.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium text-slate-900">{p.nama}</TableCell>
                            <TableCell>
                              <Badge variant={PELAMAR_STATUS_BADGE[p.status] ?? "secondary"}>{p.status}</Badge>
                            </TableCell>
                            <TableCell className="text-sm max-w-[160px] truncate" title={p.lowongan?.judul ?? ""}>{dash(p.lowongan?.judul ?? null)}</TableCell>
                            <TableCell className="text-sm whitespace-nowrap">{dash(p.lowongan?.divisi ?? null)}</TableCell>
                            <TableCell className="text-sm max-w-[180px] truncate" title={p.email}>{dash(p.email)}</TableCell>
                            <TableCell className="text-sm whitespace-nowrap">{dash(p.wa)}</TableCell>
                            <TableCell className="text-sm whitespace-nowrap">{formatTanggal(p.createdAt)}</TableCell>
                            <TableCell>
                              <a href={p.cvUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-green-700 hover:underline">
                                Lihat
                              </a>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="outline"
                                size="sm"
                                className="rounded-full bg-green-700 text-white hover:bg-green-800 cursor-pointer"
                                onClick={() =>
                                  notify(
                                    "Pelamar sudah diterima. Sinkronisasi ke Kontak dilakukan otomatis saat status diubah ke DITERIMA di halaman Karir.",
                                    "info"
                                  )
                                }
                              >
                                Sudah Diterima
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          )}

          <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            {tab === "KARYAWAN"
              ? `${karyawanFiltered.length} dari ${karyawan.length} karyawan`
              : `${pelamarFiltered.length} dari ${pelamarBelumSync.length} pelamar magang (status DITERIMA)`}
          </div>
        </CardContent>
      </Card>

      {canManage && (
        <>
          {formOpen && <KaryawanFormDialog
            open={formOpen}
            karyawan={editing as KaryawanFormValue | null}
            onClose={() => {
              setFormOpen(false);
              setEditing(null);
            }}
            onSaved={(message) => {
              notify(message, "success");
              setFormOpen(false);
              setEditing(null);
              router.refresh();
            }}
          />}

          <Dialog
            open={Boolean(deleteTarget)}
            onOpenChange={(v) => {
              if (!v && !deleting) {
                setDeleteTarget(null);
                setDeleteError("");
              }
            }}
          >
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Hapus Karyawan?</DialogTitle>
                <DialogDescription>
                  {deleteTarget
                    ? `${deleteTarget.nama}${deleteTarget.kodeKaryawan ? ` (${deleteTarget.kodeKaryawan})` : ""} akan dihapus dari master Kontak.`
                    : ""}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  Tindakan ini tidak dapat dibatalkan. Data pelanggan dan supplier tidak dapat dihapus dari halaman ini.
                </p>
                {deleteError && (
                  <p className="rounded-md bg-red-50 p-2 text-xs text-red-600">{deleteError}</p>
                )}
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDeleteTarget(null);
                      setDeleteError("");
                    }}
                    disabled={deleting}
                  >
                    Batal
                  </Button>
                  <Button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    {deleting ? "Menghapus..." : "Ya, Hapus"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}