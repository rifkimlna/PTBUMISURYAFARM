"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CalendarDays, Check, Clock, FileText, PackageSearch, Plus, Search, Wallet, X, XCircle } from "lucide-react";
import { formatRupiahDesimal } from "@/lib/format-keuangan";
import { BiayaFormDialog } from "@/components/admin/biaya-form-dialog";

export type StatusPersetujuanBiaya =
  | "TIDAK_DIMINTA"
  | "MENUNGGU"
  | "DISETUJUI"
  | "DITOLAK";

export type BiayaRow = {
  id: string;
  tanggal: string;
  nomor: string;
  kategori: string;
  penerima: string;
  status: "BELUM_LUNAS" | "LUNAS_SEBAGIAN" | "LUNAS";
  sisa: number;
  total: number;
  tags: string | null;
  sumber: "TUNAI" | "HUTANG" | "KAS";
  keterangan: string | null;
  sumberDana: string | null;
  butuhPersetujuan?: boolean;
  statusPersetujuan?: StatusPersetujuanBiaya;
  diputuskanPada?: string | null;
  diputuskanOlehNama?: string | null;
};

export type BiayaSummary = {
  bulanIni: number;
  bulanIniCount: number;
  tigaPuluhHari: number;
  tigaPuluhHariCount: number;
  belumDibayar: number;
  belumDibayarCount: number;
};

type TabKey = "biaya" | "persetujuan";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "biaya", label: "Biaya" },
  { key: "persetujuan", label: "Membutuhkan Persetujuan" },
];

const STATUS_PERSETUJUAN_LABEL: Record<StatusPersetujuanBiaya, string> = {
  TIDAK_DIMINTA: "Tidak perlu persetujuan",
  MENUNGGU: "Menunggu persetujuan",
  DISETUJUI: "Disetujui",
  DITOLAK: "Ditolak",
};

const STATUS_PERSETUJUAN_VARIANT: Record<
  Exclude<StatusPersetujuanBiaya, "TIDAK_DIMINTA">,
  "warning" | "sehat" | "destructive"
> = {
  MENUNGGU: "warning",
  DISETUJUI: "sehat",
  DITOLAK: "destructive",
};

function formatDate(value: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ApprovalBadge({ status }: { status?: StatusPersetujuanBiaya }) {
  if (!status || status === "TIDAK_DIMINTA") return null;
  return (
    <Badge variant={STATUS_PERSETUJUAN_VARIANT[status]} className="text-[10px]">
      {STATUS_PERSETUJUAN_LABEL[status]}
    </Badge>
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

export function BiayaContent({
  summary,
  rows,
  pendingApprovals = [],
  canApprove = false,
}: {
  summary: BiayaSummary;
  rows: BiayaRow[];
  pendingApprovals?: BiayaRow[];
  canApprove?: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("biaya");
  const [search, setSearch] = useState("");
  const [detailRow, setDetailRow] = useState<BiayaRow | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [decisionTarget, setDecisionTarget] = useState<{
    row: BiayaRow;
    keputusan: "SETUJUI" | "TOLAK";
  } | null>(null);
  const [deciding, setDeciding] = useState(false);
  const [decisionError, setDecisionError] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !`${r.nomor} ${r.kategori} ${r.penerima} ${r.keterangan ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, search]);

  const handleDecision = async () => {
    if (!decisionTarget) return;
    setDeciding(true);
    setDecisionError("");
    setNotice("");
    try {
      const res = await fetch(
        `/api/keuangan/biaya/${encodeURIComponent(decisionTarget.row.id)}/persetujuan`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ keputusan: decisionTarget.keputusan }),
        }
      );
      const result = await res.json().catch(() => ({ message: "Gagal memproses persetujuan biaya" }));
      if (!res.ok) throw new Error(result.message || "Gagal memproses persetujuan biaya");
      setNotice(result.message || "Persetujuan biaya disimpan");
      setDecisionTarget(null);
      setDetailRow(null);
      router.refresh();
    } catch (e) {
      setDecisionError(e instanceof Error ? e.message : "Gagal memproses persetujuan biaya");
    } finally {
      setDeciding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Biaya</h1>
          <p className="mt-1 text-sm text-slate-500">Pengeluaran PT Bumi Surya Farm</p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Buat Biaya Baru
        </Button>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="rounded-full p-1 text-green-700 hover:bg-green-100"
            aria-label="Tutup pemberitahuan"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        <SummaryCard
          label="Total Biaya Bulan Ini"
          value={summary.bulanIni}
          note={`${summary.bulanIniCount} transaksi bulan ini`}
          tone="amber"
          Icon={CalendarDays}
        />
        <SummaryCard
          label="Biaya 30 Hari Terakhir"
          value={summary.tigaPuluhHari}
          note={`${summary.tigaPuluhHariCount} transaksi 30 hari terakhir`}
          tone="red"
          Icon={Clock}
        />
        <SummaryCard
          label="Biaya Belum Dibayar"
          value={summary.belumDibayar}
          note={`${summary.belumDibayarCount} tagihan terbuka`}
          tone="green"
          Icon={Wallet}
        />
      </div>
      <p className="text-xs leading-relaxed text-slate-500">
        Saldo ditampilkan untuk semua jangka waktu, kecuali dinyatakan lain. Persetujuan biaya hanya penanda
        internal dan tidak mengubah jurnal, kas, atau laporan keuangan.
      </p>

      <div className="inline-flex w-fit items-center gap-1 rounded-full bg-slate-100 p-1 text-xs font-medium">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 transition-colors ${
              tab === t.key ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            {t.label}
            {t.key === "persetujuan" && pendingApprovals.length > 0 ? ` (${pendingApprovals.length})` : ""}
          </button>
        ))}
      </div>

      {tab === "biaya" && (
        <Card className="border-slate-200">
          <CardContent className="p-0">
            <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
              <div className="relative sm:max-w-xs sm:flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nomor, kategori, penerima, atau keterangan..."
                  className="pl-9 pr-9"
                  aria-label="Cari nomor, kategori, penerima, atau keterangan"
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
                    <TableHead>Nomor</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Penerima</TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead className="text-right">Sisa Tagihan</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Tags</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="py-10 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <PackageSearch className="h-5 w-5" />
                          </span>
                          <p className="text-sm font-medium text-slate-500">
                            {rows.length === 0 ? "Belum ada transaksi biaya." : "Tidak ada biaya yang cocok dengan filter"}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((r) => {
                      return (
                        <TableRow key={r.id}>
                          <TableCell className="text-xs text-slate-500">{formatDate(r.tanggal)}</TableCell>
                          <TableCell>
                            <div className="flex flex-col items-start gap-1">
                              <button
                                type="button"
                                onClick={() => setDetailRow(r)}
                                className="text-left text-xs font-medium text-slate-700 underline decoration-dotted hover:text-slate-900"
                                title={r.nomor}
                              >
                                {r.nomor}
                              </button>
                              <ApprovalBadge status={r.statusPersetujuan} />
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-slate-700">{r.kategori}</TableCell>
                          <TableCell className="text-sm text-slate-700">{r.penerima}</TableCell>
                          <TableCell className="max-w-[180px] text-xs text-slate-500">
                            {r.keterangan ? (
                              <span className="block truncate" title={r.keterangan}>
                                {r.keterangan}
                              </span>
                            ) : (
                              "-"
                            )}
                          </TableCell>
                          <TableCell className="text-right text-sm font-medium tracking-tight">
                            {r.sisa === 0 ? <span className="text-slate-500">-</span> : formatRupiahDesimal(r.sisa)}
                          </TableCell>
                          <TableCell className="text-right text-sm text-slate-500">
                            {formatRupiahDesimal(r.total)}
                          </TableCell>
                          <TableCell className="text-xs text-slate-500">{r.tags ?? "-"}</TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 rounded-full"
                                title="Lihat detail biaya"
                                aria-label={`Detail ${r.nomor}`}
                                onClick={() => setDetailRow(r)}
                              >
                                <Search className="h-3.5 w-3.5" />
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
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              {filtered.length} dari {rows.length} biaya
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "persetujuan" && (
        <Card className="border-slate-200">
          <CardContent className="p-0">
            {!canApprove && pendingApprovals.length > 0 && (
              <div className="border-b border-slate-100 px-4 py-3 text-xs text-slate-500">
                Hanya Super Admin yang dapat menyetujui atau menolak biaya.
              </div>
            )}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Nomor</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Penerima</TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingApprovals.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-10 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <FileText className="h-5 w-5" />
                          </span>
                          <p className="text-sm font-medium text-slate-500">
                            Belum ada biaya yang membutuhkan persetujuan.
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    pendingApprovals.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs text-slate-500">{formatDate(r.tanggal)}</TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => setDetailRow(r)}
                            className="text-left text-xs font-medium text-slate-700 underline decoration-dotted hover:text-slate-900"
                            title={r.nomor}
                          >
                            {r.nomor}
                          </button>
                        </TableCell>
                        <TableCell className="text-sm text-slate-700">{r.kategori}</TableCell>
                        <TableCell className="text-sm text-slate-700">{r.penerima}</TableCell>
                        <TableCell className="max-w-[200px] text-xs text-slate-500">
                          {r.keterangan ? (
                            <span className="block truncate" title={r.keterangan}>
                              {r.keterangan}
                            </span>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell className="text-right text-sm text-slate-500">
                          {formatRupiahDesimal(r.total)}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1.5">
                            {canApprove ? (
                              <>
                                <Button
                                  size="sm"
                                  className="h-7 bg-green-700 px-2.5 text-xs hover:bg-green-800"
                                  onClick={() => {
                                    setDecisionError("");
                                    setDecisionTarget({ row: r, keputusan: "SETUJUI" });
                                  }}
                                >
                                  <Check className="h-3.5 w-3.5" /> Setujui
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 border-red-200 px-2.5 text-xs text-red-700 hover:bg-red-50"
                                  onClick={() => {
                                    setDecisionError("");
                                    setDecisionTarget({ row: r, keputusan: "TOLAK" });
                                  }}
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Tolak
                                </Button>
                              </>
                            ) : (
                              <span className="text-xs text-slate-400">Hanya Super Admin</span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              {pendingApprovals.length} pengajuan menunggu persetujuan
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detail Biaya - baca saja, tanpa pembayaran */}
      <Dialog open={Boolean(detailRow)} onOpenChange={(v) => { if (!v) setDetailRow(null); }}>
        <DialogContent onClose={() => setDetailRow(null)} className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detail Biaya</DialogTitle>
            <DialogDescription>
              {detailRow ? `${detailRow.nomor} - ${detailRow.penerima}` : ""}
            </DialogDescription>
          </DialogHeader>
          {detailRow && (
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Tanggal</div>
                  <div>{formatDate(detailRow.tanggal)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Kategori</div>
                  <div>{detailRow.kategori}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Tags</div>
                  <div>{detailRow.tags ?? "-"}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Sisa Tagihan</div>
                  <div className="font-medium">
                    {detailRow.sisa === 0 ? "-" : formatRupiahDesimal(detailRow.sisa)}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">Total</div>
                  <div className="font-medium">{formatRupiahDesimal(detailRow.total)}</div>
                </div>
                {detailRow.sumberDana && (
                  <div>
                    <div className="text-xs uppercase tracking-wide text-slate-500">Dibayar Dari</div>
                    <div>{detailRow.sumberDana}</div>
                  </div>
                )}
                {detailRow.butuhPersetujuan && (
                  <>
                    <div>
                      <div className="text-xs uppercase tracking-wide text-slate-500">Status Persetujuan</div>
                      <div className="mt-1">
                        <ApprovalBadge status={detailRow.statusPersetujuan} />
                      </div>
                    </div>
                    <div>
                      <div className="text-xs uppercase tracking-wide text-slate-500">Diputuskan</div>
                      <div className="text-xs text-slate-600">
                        {detailRow.diputuskanPada
                          ? `${formatDateTime(detailRow.diputuskanPada)}${
                              detailRow.diputuskanOlehNama ? ` oleh ${detailRow.diputuskanOlehNama}` : ""
                            }`
                          : "-"}
                      </div>
                    </div>
                  </>
                )}
                {detailRow.keterangan && (
                  <div className="col-span-2">
                    <div className="text-xs uppercase tracking-wide text-slate-500">Keterangan</div>
                    <div className="whitespace-pre-line text-slate-600">{detailRow.keterangan}</div>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setDetailRow(null)}>Tutup</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Konfirmasi keputusan persetujuan */}
      <Dialog
        open={Boolean(decisionTarget)}
        onOpenChange={(v) => {
          if (!v && !deciding) {
            setDecisionTarget(null);
            setDecisionError("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {decisionTarget?.keputusan === "SETUJUI" ? "Setujui Biaya?" : "Tolak Biaya?"}
            </DialogTitle>
            <DialogDescription>
              {decisionTarget
                ? `${decisionTarget.row.nomor} - ${decisionTarget.row.penerima} (${formatRupiahDesimal(decisionTarget.row.total)})`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              {decisionTarget?.keputusan === "SETUJUI"
                ? "Biaya ditandai disetujui. Keputusan ini tidak membuat atau mengubah transaksi kas, jurnal, maupun laporan."
                : "Biaya ditandai ditolak. Biaya tetap tercatat dan dihitung seperti sebelumnya; keputusan ini hanya penanda internal."}
            </p>
            {decisionError && (
              <p className="rounded-md bg-red-50 p-2 text-xs text-red-600">{decisionError}</p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setDecisionTarget(null);
                  setDecisionError("");
                }}
                disabled={deciding}
              >
                Batal
              </Button>
              <Button
                onClick={handleDecision}
                disabled={deciding}
                className={
                  decisionTarget?.keputusan === "SETUJUI"
                    ? "bg-green-700 hover:bg-green-800"
                    : "bg-red-600 hover:bg-red-700"
                }
              >
                {deciding
                  ? "Memproses..."
                  : decisionTarget?.keputusan === "SETUJUI"
                    ? "Ya, Setujui"
                    : "Ya, Tolak"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <BiayaFormDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => {
          setCreateOpen(false);
        }}
      />
    </div>
  );
}
