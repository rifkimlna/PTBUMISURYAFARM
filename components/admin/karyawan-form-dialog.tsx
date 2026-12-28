"use client";

import { useState, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export type KaryawanFormValue = {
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

const STATUS_KERJA_OPTIONS = [
  { value: "", label: "Pilih status kerja" },
  { value: "TETAP", label: "Tetap" },
  { value: "TIDAK_TETAP", label: "Tidak Tetap" },
  { value: "PENDUKUNG", label: "Pendukung" },
];

const JENIS_KELAMIN_OPTIONS = [
  { value: "", label: "Pilih jenis kelamin" },
  { value: "LAKI_LAKI", label: "Laki-laki" },
  { value: "PEREMPUAN", label: "Perempuan" },
];

function toDateInput(value: string | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function toNumberInput(value: number | null) {
  if (value == null) return "";
  return String(value);
}

export function KaryawanFormDialog({
  open,
  karyawan,
  onClose,
  onSaved,
}: {
  open: boolean;
  karyawan: KaryawanFormValue | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const isEdit = Boolean(karyawan);
  const [nama, setNama] = useState(karyawan?.nama ?? "");
  const [kodeKaryawan, setKodeKaryawan] = useState(karyawan?.kodeKaryawan ?? "");
  const [jabatan, setJabatan] = useState(karyawan?.jabatan ?? "");
  const [statusKerja, setStatusKerja] = useState(karyawan?.statusKerja ?? "");
  const [lokasiKerja, setLokasiKerja] = useState(karyawan?.lokasiKerja ?? "");
  const [tanggalMasuk, setTanggalMasuk] = useState(toDateInput(karyawan?.tanggalMasuk ?? null));
  const [gajiPokok, setGajiPokok] = useState(toNumberInput(karyawan?.gajiPokok ?? null));
  const [email, setEmail] = useState(karyawan?.email ?? "");
  const [noHp, setNoHp] = useState(karyawan?.noHp ?? "");
  const [noTelepon, setNoTelepon] = useState(karyawan?.noTelepon ?? "");
  const [tanggalLahir, setTanggalLahir] = useState(toDateInput(karyawan?.tanggalLahir ?? null));
  const [jenisKelamin, setJenisKelamin] = useState(karyawan?.jenisKelamin ?? "");
  const [alamat, setAlamat] = useState(karyawan?.alamat ?? "");
  const [catatan, setCatatan] = useState(karyawan?.catatan ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        nama: nama.trim(),
        jabatan: jabatan.trim() || null,
        statusKerja: statusKerja || null,
        lokasiKerja: lokasiKerja.trim() || null,
        email: email.trim() || null,
        noHp: noHp.trim() || null,
        noTelepon: noTelepon.trim() || null,
        alamat: alamat.trim() || null,
        catatan: catatan.trim() || null,
        jenisKelamin: jenisKelamin || null,
        gajiPokok: gajiPokok.trim() === "" ? null : Number(gajiPokok),
      };
      if (!isEdit) payload.tipe = "KARYAWAN";
      if (kodeKaryawan.trim()) payload.kodeKaryawan = kodeKaryawan.trim().toUpperCase();
      if (tanggalMasuk) payload.tanggalMasuk = tanggalMasuk;
      if (tanggalLahir) payload.tanggalLahir = tanggalLahir;

      const res = await fetch(isEdit ? `/api/kontak/${encodeURIComponent(karyawan!.id)}` : "/api/kontak", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({ message: "Gagal menyimpan karyawan" }));
      if (!res.ok) {
        const detail = Array.isArray((result as { errors?: { message: string }[] }).errors)
          ? (result as { errors: { message: string }[] }).errors.map((x) => x.message).join("; ")
          : null;
        throw new Error(detail || result.message || "Gagal menyimpan karyawan");
      }
      onSaved(isEdit ? "Data karyawan berhasil diperbarui" : "Karyawan berhasil ditambahkan");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan karyawan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && !saving) onClose(); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Karyawan" : "Tambah Karyawan"}</DialogTitle>
          <DialogDescription>
            Data karyawan disimpan di master Kontak. ID karyawan kosong akan dibuat otomatis.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Nama Lengkap</label>
            <Input value={nama} onChange={(e) => setNama(e.target.value)} required placeholder="Nama karyawan" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">ID Karyawan (opsional)</label>
            <Input
              value={kodeKaryawan}
              onChange={(e) => setKodeKaryawan(e.target.value.toUpperCase())}
              placeholder="Otomatis, contoh EMP-001"
              pattern={"EMP-\\d{3,}"}
              title="Format ID karyawan: EMP-001"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Jabatan</label>
            <Input value={jabatan} onChange={(e) => setJabatan(e.target.value)} placeholder="Contoh: Mandor" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Status Pekerja</label>
            <Select value={statusKerja} onChange={(e) => setStatusKerja(e.target.value)}>
              {STATUS_KERJA_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Lokasi Kerja</label>
            <Input value={lokasiKerja} onChange={(e) => setLokasiKerja(e.target.value)} placeholder="Contoh: Kebun 1" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Tanggal Masuk</label>
            <Input type="date" value={tanggalMasuk} onChange={(e) => setTanggalMasuk(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Gaji Pokok (Rp)</label>
            <Input
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={gajiPokok}
              onChange={(e) => setGajiPokok(e.target.value)}
              placeholder="Contoh: 2500000.50"
              className="text-right"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Email</label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">No. Handphone</label>
            <Input value={noHp} onChange={(e) => setNoHp(e.target.value)} placeholder="08xxxxxxxxxx" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">No. Telepon</label>
            <Input value={noTelepon} onChange={(e) => setNoTelepon(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Tanggal Lahir</label>
            <Input type="date" value={tanggalLahir} onChange={(e) => setTanggalLahir(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Jenis Kelamin</label>
            <Select value={jenisKelamin} onChange={(e) => setJenisKelamin(e.target.value)}>
              {JENIS_KELAMIN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">Alamat</label>
            <Input value={alamat} onChange={(e) => setAlamat(e.target.value)} placeholder="Alamat karyawan" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">Catatan</label>
            <Input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Catatan tambahan" />
          </div>
          {error && (
            <div className="rounded-md bg-red-50 p-2 text-xs text-red-600 sm:col-span-2">{error}</div>
          )}
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan Karyawan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
