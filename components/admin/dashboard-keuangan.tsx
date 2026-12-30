"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PeriodeFilter } from "@/components/admin/periode-filter";
import { formatRupiahBulat, formatRupiahDesimal } from "@/lib/format-keuangan";
import {
  buatQueryPeriode,
  filterPeriodeAwal,
  validasiRentang,
  type PeriodeFilterValue,
} from "@/lib/periode-filter";

// Dashboard Keuangan PT BST — tiap section membaca API ringkasannya sendiri
// dengan filter periode inline (dropdown langsung di section, tanpa popup).
// Filter satu section tidak memengaruhi section lain.

function useSectionFilter(initial = "bulan-ini") {
  const [filter, setFilter] = useState<PeriodeFilterValue>(() => filterPeriodeAwal(initial));
  const error = validasiRentang(filter, { maxDays: 372 }) ?? "";
  return { filter, error, onChange: setFilter };
}

function useSection<T>(section: string, filter: PeriodeFilterValue | null) {
  const query = filter ? buatQueryPeriode(filter).toString() : "";
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!query) {
      setData(null);
      setLoading(false);
      setError("");
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(`/api/keuangan/dashboard?section=${section}&${query}`, { credentials: "include", cache: "no-store" })
      .then((res) => res.json())
      .then((result) => {
        if (cancelled) return;
        if (result?.success) setData(result.data as T);
        else setError(result?.message || "Gagal memuat data");
      })
      .catch(() => {
        if (!cancelled) setError("Gagal memuat data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [section, query]);
  return { data, loading, error };
}

function NominalValue({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div
      title={formatRupiahDesimal(value)}
      className={`mt-1 min-w-0 whitespace-nowrap text-[clamp(0.76rem,8cqw,1.2rem)] font-semibold leading-tight tracking-tight tabular-nums ${className}`}
    >
      {formatRupiahBulat(value)}
    </div>
  );
}

function tanggalPendek(ymd: string) {
  const date = new Date(`${ymd}T00:00:00`);
  if (Number.isNaN(date.getTime())) return ymd;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

const STAT_TONES = {
  neutral: { box: "border-slate-200 bg-slate-50/70", value: "text-slate-900" },
  green: { box: "border-emerald-200 bg-emerald-50/70", value: "text-emerald-700" },
  red: { box: "border-red-200 bg-red-50/70", value: "text-red-600" },
  amber: { box: "border-amber-200 bg-amber-50/70", value: "text-amber-700" },
} as const;

function StatCard({
  label,
  value,
  sublabel,
  tone = "neutral",
  children,
}: {
  label: string;
  value?: number;
  sublabel?: React.ReactNode;
  tone?: keyof typeof STAT_TONES;
  children?: React.ReactNode;
}) {
  const palette = STAT_TONES[tone];
  return (
    <div className={`@container flex min-w-0 flex-col rounded-xl border p-4 ${palette.box}`}>
      <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</div>
      {children ?? (value !== undefined && <NominalValue value={value} className={palette.value} />)}
      {sublabel && <div className="mt-auto pt-2 text-xs text-slate-500">{sublabel}</div>}
    </div>
  );
}

function SectionShell({
  title,
  desc,
  filter,
  actions,
  children,
}: {
  title: string;
  desc: string;
  filter: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="flex h-full min-w-0 flex-col overflow-hidden border-slate-200/90">
      <CardHeader className="space-y-0 border-b border-slate-100 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-[260px]">
            <CardTitle className="text-base font-semibold text-slate-900">{title}</CardTitle>
            <p className="mt-1.5 max-w-2xl text-xs leading-5 text-slate-500">{desc}</p>
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
        <div className="mt-4">{filter}</div>
      </CardHeader>
      <CardContent className="flex-1 p-5">{children}</CardContent>
    </Card>
  );
}

function StateMsg({ loading, error, empty, emptyText }: { loading: boolean; error: string; empty?: boolean; emptyText?: string }) {
  if (loading) return <p className="py-6 text-center text-sm text-slate-500">Memuat data...</p>;
  if (error) return <p className="py-6 text-center text-sm text-red-600">{error}</p>;
  if (empty) return <p className="py-6 text-center text-sm text-slate-500">{emptyText ?? "Belum ada data"}</p>;
  return null;
}

// Tabel dengan paginasi 5 baris per halaman (Prev/Next di bawah tabel).
function PagedTable<T>({
  head,
  rows,
  renderRow,
  emptyText,
}: {
  head: React.ReactNode;
  rows: T[];
  renderRow: (row: T, i: number) => React.ReactNode;
  emptyText?: string;
}) {
  const pageSize = 5;
  const [page, setPage] = useState(0);
  useEffect(() => {
    setPage(0);
  }, [rows.length]);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safe = Math.min(page, totalPages - 1);
  const slice = rows.slice(safe * pageSize, safe * pageSize + pageSize);
  const from = rows.length === 0 ? 0 : safe * pageSize + 1;
  const to = Math.min(rows.length, safe * pageSize + pageSize);
  const btn = "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader><TableRow className="bg-slate-50">{head}</TableRow></TableHeader>
          <TableBody>
            {slice.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="py-8 text-center text-sm text-slate-500">
                  {emptyText ?? "Belum ada data"}
                </TableCell>
              </TableRow>
            ) : (
              slice.map((r, i) => renderRow(r, safe * pageSize + i))
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-4 py-2.5">
        <span className="text-xs text-slate-500">
          {from}–{to} dari {rows.length}
        </span>
        <div className="flex items-center gap-2">
          <button type="button" className={btn} disabled={safe === 0} onClick={() => setPage(safe - 1)}>
            ← Sebelumnya
          </button>
          <span className="text-xs text-slate-500">
            {safe + 1}/{totalPages}
          </span>
          <button type="button" className={btn} disabled={safe >= totalPages - 1} onClick={() => setPage(safe + 1)}>
            Berikutnya →
          </button>
        </div>
      </div>
    </div>
  );
}

function ViewToggle({ view, onChange }: { view: "grafik" | "tabel"; onChange: (v: "grafik" | "tabel") => void }) {
  return (
    <div className="inline-flex w-fit items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
      {(["grafik", "tabel"] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`rounded-md px-3 py-1.5 capitalize transition-colors ${view === v ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
        >
          {v === "grafik" ? "Grafik" : "Tabel"}
        </button>
      ))}
    </div>
  );
}

// ---------- Grafik batang ganda + garis (SVG, tanpa dependensi baru) ----------
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  const frac = value / base;
  return (frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10) * base;
}

function BarChart<T extends { label: string }>({
  items,
  series,
  height = 240,
}: {
  items: T[];
  series: { key: string; label: string; color: string; get: (it: T) => number }[];
  height?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((es) => setWidth(Math.round(es[0]?.contentRect.width ?? 0)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const PAD = { top: 12, right: 12, bottom: 34, left: 62 };
  const max = niceMax(
    items.reduce((m, it) => Math.max(m, ...series.map((s) => Math.abs(s.get(it)))), 0)
  );
  const hasData = items.some((it) => series.some((s) => s.get(it) !== 0));

  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const step = innerW / Math.max(1, items.length);
  const barW = Math.min(Math.max((step / series.length) * 0.6, 3), 26);
  const py = (v: number) => PAD.top + innerH * (1 - v / max);
  const labelIdx = items.map((_, i) => i).filter((i) => {
    if (items.length <= 12) return true;
    return i % Math.ceil(items.length / 12) === 0 || i === items.length - 1;
  });

  return (
    <div ref={ref} className="w-full min-w-0">
      {!hasData ? (
        <p className="py-6 text-center text-sm text-slate-500">Belum ada data</p>
      ) : width === 0 ? (
        <div style={{ height }} />
      ) : (
        <>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {series.map((s) => (
          <span key={s.key} className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-slate-600">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <svg width={width} height={height} className="block w-full" role="img">
        {[0, 1, 2, 3, 4].map((i) => {
          const v = (max / 4) * i;
          return (
            <g key={i}>
              <line x1={PAD.left} x2={PAD.left + innerW} y1={py(v)} y2={py(v)} stroke="#e2e8f0" strokeWidth="1" />
              <text x={PAD.left - 8} y={py(v) + 3.5} textAnchor="end" fontSize="10" fill="#94a3b8">
                {v >= 1_000_000 ? `${(v / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : v >= 1000 ? `${Math.round(v / 1000)} rb` : Math.round(v)}
              </text>
            </g>
          );
        })}
        {items.map((it, i) => {
          const cx = PAD.left + (i + 0.5) * step;
          return (
            <g key={i}>
              {series.map((s, si) => {
                const v = s.get(it);
                if (v <= 0) return null;
                const h = Math.max(2, Math.round((innerH * v) / max));
                const x = cx - (series.length * (barW + 3)) / 2 + si * (barW + 3);
                return <rect key={s.key} x={x} y={py(v)} width={barW} height={h} rx={2.5} fill={s.color}><title>{`${it.label}: ${s.label} ${formatRupiahDesimal(v)}`}</title></rect>;
              })}
            </g>
          );
        })}
        {labelIdx.map((i) => (
          <text key={i} x={PAD.left + (i + 0.5) * step} y={height - 10} textAnchor="middle" fontSize="10" fill="#64748b">
            {items[i].label}
          </text>
        ))}
      </svg>
        </>
      )}
    </div>
  );
}

function LineChart<T extends { label: string }>({ items, get, color, height = 220 }: { items: T[]; get: (it: T) => number; color: string; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((es) => setWidth(Math.round(es[0]?.contentRect.width ?? 0)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const PAD = { top: 12, right: 12, bottom: 34, left: 62 };
  const vals = items.map((it) => get(it));
  const max = niceMax(vals.reduce((m, v) => Math.max(m, v), 0));
  const min = Math.min(0, ...vals);
  const span = max - min || 1;
  const hasData = vals.some((v) => v !== 0);
  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const px = (i: number) => (items.length === 1 ? PAD.left + innerW / 2 : PAD.left + (i * innerW) / (items.length - 1));
  const py = (v: number) => PAD.top + innerH * (1 - (v - min) / span);
  const axis = (v: number) =>
    v >= 1_000_000 || v <= -1_000_000
      ? `${(v / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`
      : Math.abs(v) >= 1000
        ? `${Math.round(v / 1000)} rb`
        : Math.round(v);
  const d = items.map((it, i) => `${i === 0 ? "M" : "L"} ${px(i).toFixed(1)} ${py(get(it)).toFixed(1)}`).join(" ");
  return (
    <div ref={ref} className="w-full min-w-0">
      {!hasData ? (
        <p className="py-6 text-center text-sm text-slate-500">Belum ada data</p>
      ) : width === 0 ? (
        <div style={{ height }} />
      ) : (
      <svg width={width} height={height} className="block w-full" role="img">
        {[0, 1, 2, 3, 4].map((i) => {
          const v = min + (span / 4) * i;
          return (
            <g key={i}>
              <line x1={PAD.left} x2={PAD.left + innerW} y1={py(v)} y2={py(v)} stroke="#e2e8f0" strokeWidth="1" />
              <text x={PAD.left - 8} y={py(v) + 3.5} textAnchor="end" fontSize="10" fill="#94a3b8">
                {axis(v)}
              </text>
            </g>
          );
        })}
        {min < 0 && (
          <line x1={PAD.left} x2={PAD.left + innerW} y1={py(0)} y2={py(0)} stroke="#94a3b8" strokeWidth="1" strokeDasharray="4 3" />
        )}
        <path d={d} stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {items.map((it, i) => (
          <g key={i}>
            <circle cx={px(i)} cy={py(get(it))} r="3.5" fill={color} stroke="#fff" strokeWidth="2">
              <title>{`${it.label}: ${formatRupiahDesimal(get(it))}`}</title>
            </circle>
            {(items.length <= 12 || i % Math.ceil(items.length / 12) === 0 || i === items.length - 1) && (
              <text x={px(i)} y={height - 10} textAnchor="middle" fontSize="10" fill="#64748b">{it.label}</text>
            )}
          </g>
        ))}
      </svg>
      )}
    </div>
  );
}

// ================= SECTION 1: ARUS KAS =================
type ArusKasData = { totalMasuk: number; totalKeluar: number; bersih: number; items: { label: string; masuk: number; keluar: number; bersih: number }[] };
function ArusKasSection() {
  const { filter, error: filterError, onChange } = useSectionFilter();
  const [view, setView] = useState<"grafik" | "tabel">("grafik");
  const { data, loading, error } = useSection<ArusKasData>("arus-kas", filterError ? null : filter);
  return (
    <SectionShell
      title="Arus Kas"
      desc="Kas masuk, kas keluar, dan perpindahan kas bersih dari transaksi Kas & Bank."
      filter={<PeriodeFilter value={filter} onChange={onChange} error={filterError} />}
      actions={<ViewToggle view={view} onChange={setView} />}
    >
      <StateMsg loading={loading} error={error} />
      {data && !filterError && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Total Kas Masuk" value={data.totalMasuk} tone="green" />
            <StatCard label="Total Kas Keluar" value={data.totalKeluar} tone="red" />
            <StatCard
              label="Perpindahan Kas Bersih"
              value={data.bersih}
              tone={data.bersih >= 0 ? "green" : "red"}
            />
          </div>
          {view === "grafik" ? (
            <div className="rounded-xl border border-slate-200 p-4">
              <BarChart
                items={data.items}
                series={[
                  { key: "masuk", label: "Masuk", color: "#16a34a", get: (it) => it.masuk },
                  { key: "keluar", label: "Keluar", color: "#ef4444", get: (it) => it.keluar },
                ]}
              />
            </div>
          ) : (
            <PagedTable
              head={<><TableHead>Periode</TableHead><TableHead className="text-right">Total Kas Masuk</TableHead><TableHead className="text-right">Total Kas Keluar</TableHead><TableHead className="text-right">Perpindahan Kas Bersih</TableHead></>}
              rows={data.items.filter((it) => it.masuk !== 0 || it.keluar !== 0)}
              emptyText="Belum ada transaksi pada periode ini"
              renderRow={(it) => (
                <TableRow key={it.label}>
                  <TableCell className="text-xs font-medium text-slate-600">{it.label}</TableCell>
                  <TableCell className="text-right text-xs tabular-nums">{formatRupiahDesimal(it.masuk)}</TableCell>
                  <TableCell className="text-right text-xs tabular-nums">{formatRupiahDesimal(it.keluar)}</TableCell>
                  <TableCell className={`text-right text-xs font-medium tabular-nums ${it.bersih >= 0 ? "text-green-700" : "text-red-600"}`}>{formatRupiahDesimal(it.bersih)}</TableCell>
                </TableRow>
              )}
            />
          )}
        </div>
      )}
    </SectionShell>
  );
}

// ================= SECTION 2 & 3: TERHUTANG =================
type TerhutangData = { belumDibayar: { count: number; nominal: number }; telatDibayar: { count: number; nominal: number }; lunas: { count: number; nominal: number } };
function TerhutangSection({ section, title, desc }: { section: "penjualan-terhutang" | "tagihan-belum-dibayar"; title: string; desc: string }) {
  const { filter, error: filterError, onChange } = useSectionFilter();
  const { data, loading, error } = useSection<TerhutangData>(section, filterError ? null : filter);
  const rows = data ? [
    { label: "Belum Dibayar", count: data.belumDibayar.count, nominal: data.belumDibayar.nominal, box: "border-amber-200 bg-amber-50/70", value: "text-amber-700" },
    { label: "Telat Dibayar", count: data.telatDibayar.count, nominal: data.telatDibayar.nominal, box: "border-red-200 bg-red-50/70", value: "text-red-600" },
    { label: "Lunas", count: data.lunas.count, nominal: data.lunas.nominal, box: "border-emerald-200 bg-emerald-50/70", value: "text-emerald-700" },
  ] : [];
  return (
    <SectionShell title={title} desc={desc} filter={<PeriodeFilter value={filter} onChange={onChange} error={filterError} />}>
      <StateMsg loading={loading} error={error} />
      {data && !filterError && (
        <div className="space-y-2.5">
          {rows.map((c) => (
            <div
              key={c.label}
              className={`@container flex min-w-0 items-center justify-between gap-3 rounded-xl border p-4 ${c.box}`}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-700">{c.label}</div>
                <div className="mt-1 text-xs text-slate-500">{c.count} transaksi</div>
              </div>
              <NominalValue value={c.nominal} className={`mt-0 shrink-0 text-right ${c.value}`} />
            </div>
          ))}
        </div>
      )}
    </SectionShell>
  );
}

// ================= SECTION 4: LABA RUGI =================
type LabaRugiData = { pendapatan: number; beban: number; labaBersih: number; basis: string; items: { label: string; pendapatan: number; beban: number; laba: number }[] };
function LabaRugiSection() {
  const { filter, error: filterError, onChange } = useSectionFilter();
  const [view, setView] = useState<"grafik" | "tabel">("grafik");
  const { data, loading, error } = useSection<LabaRugiData>("laba-rugi", filterError ? null : filter);
  return (
    <SectionShell
      title="Laba Rugi"
      desc="Pendapatan vs beban basis akrual, sama dengan Laporan Laba Rugi."
      filter={<PeriodeFilter value={filter} onChange={onChange} error={filterError} />}
      actions={<ViewToggle view={view} onChange={setView} />}
    >
      <StateMsg loading={loading} error={error} />
      {data && !filterError && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Pendapatan" value={data.pendapatan} tone="green" />
            <StatCard label="Beban" value={data.beban} tone="red" />
            <StatCard
              label="Laba Bersih"
              value={data.labaBersih}
              tone={data.labaBersih >= 0 ? "green" : "red"}
            />
          </div>
          {view === "grafik" ? (
            <div className="rounded-xl border border-slate-200 p-4">
              <BarChart
                items={data.items}
                series={[
                  { key: "pendapatan", label: "Pendapatan", color: "#16a34a", get: (it) => it.pendapatan },
                  { key: "beban", label: "Beban", color: "#ef4444", get: (it) => it.beban },
                  { key: "laba", label: "Laba Bersih", color: "#0f766e", get: (it) => it.laba },
                ]}
              />
            </div>
          ) : (
            <PagedTable
              head={<><TableHead>Periode</TableHead><TableHead className="text-right">Pendapatan</TableHead><TableHead className="text-right">Beban</TableHead><TableHead className="text-right">Laba Bersih</TableHead></>}
              rows={data.items.filter((it) => it.pendapatan !== 0 || it.beban !== 0)}
              emptyText="Belum ada transaksi pada periode ini"
              renderRow={(it) => (
                <TableRow key={it.label}>
                  <TableCell className="text-xs font-medium text-slate-600">{it.label}</TableCell>
                  <TableCell className="text-right text-xs tabular-nums">{formatRupiahDesimal(it.pendapatan)}</TableCell>
                  <TableCell className="text-right text-xs tabular-nums">{formatRupiahDesimal(it.beban)}</TableCell>
                  <TableCell className={`text-right text-xs font-medium tabular-nums ${it.laba >= 0 ? "text-green-700" : "text-red-600"}`}>{formatRupiahDesimal(it.laba)}</TableCell>
                </TableRow>
              )}
            />
          )}
        </div>
      )}
    </SectionShell>
  );
}

// ================= SECTION 4B: RINCIAN PENDAPATAN & BEBAN =================
type RincianPendapatanBebanData = {
  pendapatan: { total: number; items: { kode: string; nama: string; nilai: number }[] };
  beban: { total: number; items: { golongan: string; nilai: number }[] };
  periode: string;
};

function HorizontalBarList<T>({
  items,
  getLabel,
  getValue,
  barClass,
  emptyText,
}: {
  items: T[];
  getLabel: (item: T) => string;
  getValue: (item: T) => number;
  barClass: string;
  emptyText: string;
}) {
  if (items.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-500">{emptyText}</p>;
  }
  const max = items.reduce((m, it) => Math.max(m, Math.abs(getValue(it))), 0);
  return (
    <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
      {items.map((it, i) => {
        const value = getValue(it);
        const width = max > 0 ? Math.max(2, (Math.abs(value) / max) * 100) : 0;
        const label = getLabel(it);
        return (
          <div key={`${label}-${i}`}>
            <div className="flex items-start justify-between gap-3 text-sm">
              <span className="min-w-0 flex-1 truncate font-medium text-slate-700" title={label}>
                {label}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-slate-500">
                {formatRupiahDesimal(value)}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${barClass}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RincianPendapatanBebanSection() {
  const { filter, error: filterError, onChange } = useSectionFilter();
  const { data, loading, error } = useSection<RincianPendapatanBebanData>(
    "rincian-pendapatan-beban",
    filterError ? null : filter
  );
  const pendapatanItems = data
    ? [...data.pendapatan.items].sort((a, b) => b.nilai - a.nilai)
    : [];
  const bebanItems = data
    ? [...data.beban.items].sort((a, b) => b.nilai - a.nilai)
    : [];
  return (
    <SectionShell
      title="Rincian Pendapatan & Beban"
      desc="Pendapatan per akun dan beban per golongan dari sumber yang sama dengan Laba Rugi."
      filter={<PeriodeFilter value={filter} onChange={onChange} error={filterError} />}
    >
      <StateMsg loading={loading} error={error} />
      {data && !filterError && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex h-full min-w-0 flex-col rounded-xl border border-slate-200 p-4">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Pendapatan per Akun (Rp)</h3>
                <p className="mt-0.5 text-xs text-slate-500">Akun pendapatan pada periode terpilih</p>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">Total Pendapatan</div>
                <div className="text-sm font-semibold tabular-nums text-emerald-700">
                  {formatRupiahDesimal(data.pendapatan.total)}
                </div>
              </div>
            </div>
            <HorizontalBarList
              items={pendapatanItems}
              getLabel={(it) => `${it.kode} - ${it.nama}`}
              getValue={(it) => it.nilai}
              barClass="bg-emerald-500"
              emptyText="Belum ada pendapatan pada periode ini"
            />
          </div>
          <div className="flex h-full min-w-0 flex-col rounded-xl border border-slate-200 p-4">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Beban per Golongan (Rp)</h3>
                <p className="mt-0.5 text-xs text-slate-500">Beban dan HPP pada periode terpilih</p>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">Total Beban</div>
                <div className="text-sm font-semibold tabular-nums text-orange-700">
                  {formatRupiahDesimal(data.beban.total)}
                </div>
              </div>
            </div>
            <HorizontalBarList
              items={bebanItems}
              getLabel={(it) => it.golongan}
              getValue={(it) => it.nilai}
              barClass="bg-orange-500"
              emptyText="Belum ada beban pada periode ini"
            />
          </div>
        </div>
      )}
    </SectionShell>
  );
}

// ================= SECTION 5: BIAYA OPERASIONAL =================
type BiayaData = { total: number; items: { kategori: string; nominal: number; count: number }[] };
function BiayaOperasionalSection() {
  const { filter, error: filterError, onChange } = useSectionFilter();
  const { data, loading, error } = useSection<BiayaData>("biaya-operasional", filterError ? null : filter);
  return (
    <SectionShell
      title="Biaya Operasional"
      desc="Rincian beban operasional per kategori dari transaksi pengeluaran."
      filter={<PeriodeFilter value={filter} onChange={onChange} error={filterError} />}
    >
      <StateMsg loading={loading} error={error} empty={!!data && data.items.length === 0} />
      {data && data.items.length > 0 && !filterError && (
        <div className="space-y-4">
          <StatCard label="Total Biaya Operasional" value={data.total} />
          <div className="rounded-xl border border-slate-200 p-4">
            <ul className="space-y-3.5">
              {data.items.map((it) => (
                <li key={it.kategori}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium text-slate-700" title={it.kategori}>{it.kategori}</span>
                    <span className="shrink-0 text-xs tabular-nums text-slate-500">{formatRupiahDesimal(it.nominal)} · {it.count}x</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-emerald-600" style={{ width: `${data.total > 0 ? Math.max(2, (it.nominal / data.total) * 100) : 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </SectionShell>
  );
}

// ================= SECTION 6: AKUN TERPANTAU =================
type AkunData = { akun: { kode: string; nama: string; saldo: number; count?: number }[] };
function AkunTerpantauSection() {
  const { filter, error: filterError, onChange } = useSectionFilter();
  const { data, loading, error } = useSection<AkunData>("akun-terpantau", filterError ? null : filter);
  return (
    <SectionShell
      title="Daftar Akun Terpantau"
      desc="Saldo akun penting per tanggal akhir: Kas/Bank/Tabungan, Piutang, dan Utang."
      filter={<PeriodeFilter value={filter} onChange={onChange} error={filterError} />}
    >
      <StateMsg loading={loading} error={error} />
      {data && !filterError && (
        <PagedTable
          head={<><TableHead>Akun COA</TableHead><TableHead className="text-right">Saldo per {tanggalPendek(filter.sampai)}</TableHead></>}
          rows={data.akun}
          renderRow={(a) => (
            <TableRow key={a.kode}>
              <TableCell className="text-sm font-medium text-slate-700">{a.kode} - {a.nama}</TableCell>
              <TableCell className="text-right text-sm tabular-nums">
                {formatRupiahDesimal(a.saldo)}
                {a.count !== undefined && <span className="ml-1 text-xs text-slate-500">({a.count} transaksi)</span>}
              </TableCell>
            </TableRow>
          )}
        />
      )}
    </SectionShell>
  );
}

// ================= SECTION 7: PRODUK TERLARIS =================
type ProdukData = { items: { deskripsi: string; unit: string; qty: number; nilai: number; transaksi: number }[] };
function ProdukTerlarisSection() {
  const { filter, error: filterError, onChange } = useSectionFilter();
  const { data, loading, error } = useSection<ProdukData>("produk-terlaris", filterError ? null : filter);
  return (
    <SectionShell
      title="Produk Terlaris"
      desc="Peringkat penjualan dari item Penagihan nyata, berdasarkan nilai tertinggi."
      filter={<PeriodeFilter value={filter} onChange={onChange} error={filterError} />}
    >
      <StateMsg loading={loading} error={error} empty={!!data && data.items.length === 0} />
      {data && data.items.length > 0 && !filterError && (
        <PagedTable
          head={<><TableHead>#</TableHead><TableHead>Produk</TableHead><TableHead className="text-right">Terjual</TableHead><TableHead className="text-right">Nilai</TableHead><TableHead className="text-right">Transaksi</TableHead></>}
          rows={data.items}
          renderRow={(it, i) => (
            <TableRow key={`${it.deskripsi}-${i}`}>
              <TableCell className="text-xs text-slate-500">{i + 1}</TableCell>
              <TableCell className="text-sm font-medium text-slate-700">{it.deskripsi}</TableCell>
              <TableCell className="text-right text-xs tabular-nums">{it.qty.toLocaleString("id-ID")} {it.unit}</TableCell>
              <TableCell className="text-right text-sm font-medium tabular-nums">{formatRupiahDesimal(it.nilai)}</TableCell>
              <TableCell className="text-right text-xs text-slate-500">{it.transaksi}x</TableCell>
            </TableRow>
          )}
        />
      )}
    </SectionShell>
  );
}

// ================= SECTION 8: PIUTANG USAHA =================
type PiutangData = { saldo: number; count: number; items: { label: string; terbentuk: number; terlunasi: number; saldo: number }[] };
function PiutangUsahaSection() {
  const { filter, error: filterError, onChange } = useSectionFilter();
  const { data, loading, error } = useSection<PiutangData>("piutang-usaha", filterError ? null : filter);
  return (
    <SectionShell
      title="Piutang Usaha"
      desc="Saldo piutang per tanggal akhir serta piutang terbentuk vs pelunasan dari transaksi nyata."
      filter={<PeriodeFilter value={filter} onChange={onChange} error={filterError} />}
    >
      <StateMsg loading={loading} error={error} />
      {data && !filterError && (
        <div className="space-y-4">
          <StatCard
            label="Saldo Piutang"
            value={data.saldo}
            tone="amber"
            sublabel={`Per ${tanggalPendek(filter.sampai)} · ${data.count} piutang terbuka`}
          />
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="mb-2 text-xs font-medium text-slate-500">Perkembangan saldo piutang</div>
            <LineChart items={data.items} get={(it) => it.saldo} color="#16a34a" />
          </div>
        </div>
      )}
    </SectionShell>
  );
}

// ================= SECTION 9: KAS =================
type KasData = { saldoBank: number; saldoJurnal: number; rekonsiliasi: { perlu: number; didukung: boolean }; items: { label: string; saldo: number }[] };
function KasSection() {
  const { filter, error: filterError, onChange } = useSectionFilter();
  const { data, loading, error } = useSection<KasData>("kas", filterError ? null : filter);
  return (
    <SectionShell
      title="Kas"
      desc="Posisi saldo per tanggal akhir dan pergerakan kas dari transaksi Kas & Bank. Rekonsiliasi belum didukung sistem."
      filter={<PeriodeFilter value={filter} onChange={onChange} error={filterError} />}
    >
      <StateMsg loading={loading} error={error} />
      {data && !filterError && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Saldo di Bank"
              value={data.saldoBank}
              sublabel={`Per ${tanggalPendek(filter.sampai)}`}
            />
            <StatCard
              label="Saldo Kas & Bank"
              value={data.saldoJurnal}
              tone="green"
              sublabel={`Per ${tanggalPendek(filter.sampai)}`}
            />
            <StatCard
              label="Perlu Rekonsiliasi"
              sublabel="Fitur rekonsiliasi belum tersedia"
              tone="neutral"
            >
              <div className="mt-1 whitespace-nowrap text-[clamp(0.9rem,8cqw,1.2rem)] font-semibold leading-tight tracking-tight tabular-nums text-slate-900">
                {data.rekonsiliasi.perlu} transaksi
              </div>
            </StatCard>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <LineChart items={data.items} get={(it) => it.saldo} color="#16a34a" />
          </div>
        </div>
      )}
    </SectionShell>
  );
}

// ================= KARIR SUMMARY =================
type KarirSummary = { lowongan: number; lowonganAktif: number; pelamarTotal: number; pelamarBaru: number; magang: number };
function KarirSummarySection() {
  const [data, setData] = useState<KarirSummary | null>(null);
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/keuangan/karir/lowongan", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/keuangan/karir/pelamar", { credentials: "include" }).then((r) => r.json()),
    ])
      .then(([low, pel]) => {
        if (cancelled) return;
        const ls = low?.success ? (low.data as { isActive: boolean }[]) : [];
        const ps = pel?.success ? (pel.data as { status: string; tipe: string }[]) : [];
        setData({
          lowongan: ls.length,
          lowonganAktif: ls.filter((l) => l.isActive).length,
          pelamarTotal: ps.length,
          pelamarBaru: ps.filter((p) => p.status === "BARU").length,
          magang: ps.filter((p) => p.tipe === "MAGANG").length,
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  if (!data) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {[
        { label: "Total Lowongan", value: data.lowongan, color: "text-slate-900" },
        { label: "Lowongan Aktif", value: data.lowonganAktif, color: "text-green-700" },
        { label: "Total Pelamar", value: data.pelamarTotal, color: "text-slate-900" },
        { label: "Pelamar Baru", value: data.pelamarBaru, color: "text-amber-600" },
        { label: "Pelamar Magang", value: data.magang, color: "text-blue-700" },
      ].map((c) => (
        <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">{c.label}</div>
          <div className={`mt-1 text-xl font-semibold tabular-nums ${c.color}`}>{c.value}</div>
        </div>
      ))}
    </div>
  );
}

export function DashboardKeuangan() {
  return (
    <div className="min-w-0 space-y-5 lg:space-y-6">
      <KarirSummarySection />
      <ArusKasSection />
      <div className="grid min-w-0 gap-4 sm:gap-6 xl:grid-cols-2">
        <TerhutangSection section="penjualan-terhutang" title="Penjualan Terhutang" desc="Status piutang penjualan (belum, telat, lunas) pada periode." />
        <TerhutangSection section="tagihan-belum-dibayar" title="Tagihan Belum Dibayar" desc="Status hutang usaha (belum, telat, lunas) pada periode." />
      </div>
      <LabaRugiSection />
      <RincianPendapatanBebanSection />
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <BiayaOperasionalSection />
        <AkunTerpantauSection />
      </div>
      <ProdukTerlarisSection />
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <PiutangUsahaSection />
        <KasSection />
      </div>
    </div>
  );
}
