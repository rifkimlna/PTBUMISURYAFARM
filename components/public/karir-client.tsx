"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  MapPin,
  Search,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Lowongan = {
  id: string;
  judul: string;
  divisi: string;
  lokasi: string;
  tipe: "KERJA" | "MAGANG";
  deskripsi: string;
  kualifikasi: string;
  deadline: string | null;
};

type Tab = "SEMUA" | "KERJA" | "MAGANG";

const TABS: { value: Tab; label: string }[] = [
  { value: "SEMUA", label: "Semua" },
  { value: "KERJA", label: "Pekerjaan" },
  { value: "MAGANG", label: "Magang" },
];

function fmtDeadline(d: string | null) {
  return d
    ? new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
    : null;
}

export function KarirClient() {
  const [items, setItems] = useState<Lowongan[]>([]);
  const [tab, setTab] = useState<Tab>("SEMUA");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [formFor, setFormFor] = useState<Lowongan | null>(null);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [wa, setWa] = useState("");
  const [cv, setCv] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const r = await fetch("/api/karir/lowongan");
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.success) {
        throw new Error(j?.message || "Gagal memuat daftar lowongan.");
      }
      setItems(Array.isArray(j.data) ? j.data : []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Gagal memuat daftar lowongan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter(
      (i) =>
        (tab === "SEMUA" || i.tipe === tab) &&
        (!query ||
          i.judul.toLowerCase().includes(query) ||
          i.divisi.toLowerCase().includes(query) ||
          i.lokasi.toLowerCase().includes(query))
    );
  }, [items, tab, q]);

  function openForm(l: Lowongan) {
    setSent(false);
    setError("");
    setCv(null);
    setFormFor(l);
  }

  function handleDialogOpen(open: boolean) {
    if (!open) setFormFor(null);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formFor) return;
    setError("");
    if (cv && cv.size > 5 * 1024 * 1024) {
      setError("Ukuran CV melebihi 5 MB. Kompres atau unggah PDF yang lebih kecil.");
      return;
    }
    if (cv && cv.type && cv.type !== "application/pdf") {
      setError("CV harus berupa file PDF.");
      return;
    }
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("lowonganId", formFor.id);
      fd.append("nama", nama.trim());
      fd.append("email", email.trim());
      fd.append("wa", wa.trim());
      if (cv) fd.append("cv", cv);
      const r = await fetch("/api/karir/lamar", { method: "POST", body: fd });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.success) {
        throw new Error(j?.message || "Gagal mengirim lamaran.");
      }
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengirim lamaran.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter jenis lowongan">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={tab === t.value}
                onClick={() => setTab(t.value)}
                className={`min-h-10 rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2 ${
                  tab === t.value
                    ? "bg-green-800 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full sm:max-w-xs">
          <label htmlFor="cari-lowongan" className="mb-1.5 block text-sm font-medium text-slate-800">
            Cari lowongan
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            />
            <Input
              id="cari-lowongan"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Posisi, divisi, atau lokasi"
              className="rounded-full pl-10 pr-10"
              autoComplete="off"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Hapus pencarian"
                className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p role="status" aria-live="polite" className="text-sm text-slate-600">
        {loading
          ? "Memuat lowongan..."
          : loadError
            ? "Daftar lowongan belum dapat ditampilkan."
            : `${filtered.length} lowongan tersedia`}
      </p>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="h-6 w-24 animate-pulse rounded-md bg-slate-100 motion-reduce:animate-none" />
              <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
              <div className="mt-3 space-y-2">
                <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
              </div>
              <div className="mt-6 h-10 w-full animate-pulse rounded-full bg-slate-100 motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
          <AlertTriangle aria-hidden="true" className="mx-auto h-8 w-8 text-amber-700" />
          <h2 className="mt-3 text-base font-semibold text-amber-900">Lowongan belum dapat dimuat</h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-amber-800">
            Terjadi kendala saat mengambil data lowongan. Silakan coba lagi beberapa saat lagi.
          </p>
          <Button type="button" onClick={() => load()} className="mt-4 rounded-full">
            Coba lagi
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Search aria-hidden="true" className="mx-auto h-8 w-8 text-slate-500" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            {items.length === 0 ? "Belum ada lowongan tersedia" : "Tidak ada lowongan yang cocok"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">
            {items.length === 0
              ? "Saat ini belum ada posisi yang dibuka. Silakan cek kembali nanti."
              : "Coba kata kunci lain atau ubah filter jenis lowongan."}
          </p>
          {(q || tab !== "SEMUA") && items.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setQ("");
                setTab("SEMUA");
              }}
              className="mt-4 rounded-full"
            >
              Reset filter
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((l) => {
            const deadline = fmtDeadline(l.deadline);
            return (
              <article
                key={l.id}
                className="flex min-h-[260px] flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <span
                  className={`inline-flex w-fit items-center rounded-md px-2.5 py-1 text-xs font-bold tracking-wide text-white ${
                    l.tipe === "KERJA" ? "bg-green-800" : "bg-amber-700"
                  }`}
                >
                  {l.tipe === "KERJA" ? "PEKERJAAN" : "MAGANG"}
                </span>
                <div className="mt-3 min-w-0 flex-1">
                  <h2 className="text-base font-semibold leading-snug text-slate-900">{l.judul}</h2>
                  <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                    <li className="flex items-center gap-2">
                      <Briefcase aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500" /> {l.divisi}
                    </li>
                    <li className="flex items-center gap-2">
                      <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500" /> {l.lokasi}
                    </li>
                    {deadline && (
                      <li className="flex items-center gap-2">
                        <Clock aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500" /> Tutup {deadline}
                      </li>
                    )}
                  </ul>
                </div>
                <Button
                  type="button"
                  onClick={() => openForm(l)}
                  aria-label={`Lamar posisi ${l.judul}`}
                  className="mt-5 w-full rounded-full"
                >
                  Lamar
                </Button>
              </article>
            );
          })}
        </div>
      )}

      {/* Form lamaran — Dialog aksesibel (focus trap, Escape, restore focus) */}
      <Dialog open={formFor !== null} onOpenChange={handleDialogOpen}>
        {formFor && (
          <DialogContent className="sm:max-w-lg">
            {sent ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                  <CheckCircle2 aria-hidden="true" className="h-6 w-6 text-green-800" />
                </div>
                <DialogHeader className="mt-4 items-center pr-0 text-center">
                  <DialogTitle>Lamaran terkirim</DialogTitle>
                  <DialogDescription>
                    Lamaran Anda untuk posisi {formFor.judul} sudah kami terima. Kami akan menghubungi Anda via
                    WhatsApp atau email.
                  </DialogDescription>
                </DialogHeader>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFormFor(null)}
                  className="mt-4 rounded-full"
                >
                  Tutup
                </Button>
              </div>
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle>Lamar: {formFor.judul}</DialogTitle>
                  <DialogDescription>
                    {formFor.divisi} • {formFor.lokasi}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="karir-nama">Nama lengkap</Label>
                    <Input
                      id="karir-nama"
                      name="nama"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      required
                      autoComplete="name"
                      placeholder="Nama Anda"
                      disabled={sending}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="karir-email">Email</Label>
                      <Input
                        id="karir-email"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoComplete="email"
                        placeholder="nama@email.com"
                        disabled={sending}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="karir-wa">No. WhatsApp</Label>
                      <Input
                        id="karir-wa"
                        name="wa"
                        type="tel"
                        value={wa}
                        onChange={(e) => setWa(e.target.value)}
                        required
                        autoComplete="tel"
                        inputMode="tel"
                        placeholder="08xxxxxxxxxx"
                        disabled={sending}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="karir-cv">CV (PDF, maks 5 MB)</Label>
                    <label
                      htmlFor="karir-cv"
                      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-400 bg-white px-4 py-3 text-sm text-slate-700 transition-colors hover:border-green-700 hover:text-green-800 focus-within:ring-2 focus-within:ring-green-700"
                    >
                      <Upload aria-hidden="true" className="h-4 w-4 shrink-0" />
                      <span className="truncate">{cv ? cv.name : "Pilih file CV (PDF)"}</span>
                    </label>
                    <input
                      id="karir-cv"
                      name="cv"
                      type="file"
                      accept="application/pdf"
                      className="sr-only"
                      onChange={(e) => setCv(e.target.files?.[0] || null)}
                      required
                      disabled={sending}
                    />
                  </div>
                  {error && (
                    <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                      <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                    </div>
                  )}
                  <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setFormFor(null)}
                      disabled={sending}
                      className="flex-1 rounded-full"
                    >
                      Batal
                    </Button>
                    <Button type="submit" disabled={sending} aria-busy={sending} className="flex-1 rounded-full">
                      {sending ? (
                        <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                      ) : (
                        <GraduationCap aria-hidden="true" className="h-4 w-4" />
                      )}
                      {sending ? "Mengirim..." : "Kirim Lamaran"}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
