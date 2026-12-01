"use client";
import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, ArrowLeft, Pencil, Sprout, Camera, Upload, Save } from "lucide-react";
import { isRealFotoUrl } from "@/lib/utils";
import { stampGeotagPhoto } from "@/lib/geotag-stamp";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Props = {
  pohon: {
    id: string;
    namaPohon: string;
    varietas: string;
    lokasiBlok: string;
    tanggalTanam: string;
    koordinat: string;
    status: string;
    hasilPanen: string;
    pemupukan: string;
    pengobatan: string;
    tinggiM: string;
    lingkarBatangCm: string;
    phTanah: string;
    fotoGeotagUrl: string | null;
    latitude: number | null;
    longitude: number | null;
    geotagSource: string | null;
  };
  riwayat: { id: string; gejala: string; tindakan: string; fotoUrl: string | null; tanggalCek: string; petugasNama: string }[];
  panenTerakhir: { kg: string; tanggal: string } | null;
};

type PohonMasterPayload = {
  namaPohon?: string | null;
  varietas?: string;
  lokasiBlok?: string;
  tanggalTanam?: string;
  koordinat?: string | null;
  status?: string;
  hasilPanen?: number | null;
  tinggiM?: number | null;
  lingkarBatangCm?: number | null;
  phTanah?: number | null;
};

type LapanganSnapshotPayload = {
  pemupukan?: string | null;
  pengobatan?: string | null;
  status?: string;
};

export function EditMasterForm({ pohon, riwayat, panenTerakhir }: Props) {
  const router = useRouter();
  const [form, setForm] = useState(pohon);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // riwayat admin
  const [gejala, setGejala] = useState("");
  const [tindakan, setTindakan] = useState("");
  const [tanggalCek, setTanggalCek] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [rLoading, setRLoading] = useState(false);
  const [rMsg, setRMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [blokList, setBlokList] = useState<string[]>([]);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";
    fetch("/api/blok", { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const rows = j?.data;
        if (Array.isArray(rows) && rows.length > 0) setBlokList(rows.map((b: { nama: string }) => b.nama));
      })
      .catch(() => {});
  }, []);

  // ganti foto
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [fotoLoading, setFotoLoading] = useState(false);
  const [fotoMsg, setFotoMsg] = useState<string | null>(null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(pohon.fotoGeotagUrl);
  const fotoRef = useRef<HTMLInputElement>(null);

  const onFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setFotoFile(f);
    if (f) setFotoPreview(URL.createObjectURL(f));
    else setFotoPreview(null);
  };

  function parseKoordinatInput(text: string): { lat: number; lng: number } | null {
    const parts = (text || "").split(",").map((s) => parseFloat(s.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      if (parts[0] >= -90 && parts[0] <= 90 && parts[1] >= -180 && parts[1] <= 180) return { lat: parts[0], lng: parts[1] };
    }
    return null;
  }

  async function submitFoto(e: React.FormEvent) {
    e.preventDefault();
    if (!fotoFile) {
      setFotoMsg("Pilih foto dulu");
      return;
    }
    setFotoLoading(true);
    setFotoMsg(null);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";
      // Pakai koordinat TERBARU dari form (bukan props awal) biar stamp tidak basi
      const parsedKoord = parseKoordinatInput(form.koordinat || "");
      const lat = parsedKoord?.lat ?? pohon.latitude;
      const lng = parsedKoord?.lng ?? pohon.longitude;
      const stamped = lat != null && lng != null
        ? await stampGeotagPhoto(fotoFile, {
            pohonId: pohon.id,
            latitude: lat,
            longitude: lng,
            source: pohon.geotagSource,
          })
        : fotoFile;
      const fd = new FormData();
      fd.set("foto", stamped);
      if (lat != null) fd.set("latitude", String(lat));
      if (lng != null) fd.set("longitude", String(lng));
      if (pohon.geotagSource) fd.set("source", pohon.geotagSource);
      fd.set("geotagTimestamp", new Date().toISOString());
      const res = await fetch(`/api/pohon/${pohon.id}/geotag`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message || j.error || "Gagal ganti foto");
      setFotoUrl(j.data?.fotoGeotagUrl || null);
      setFotoMsg("Foto diperbarui");
      setFotoFile(null);
      setFotoPreview(null);
      if (fotoRef.current) fotoRef.current.value = "";
    } catch (e: unknown) {
      setFotoMsg(e instanceof Error ? e.message : "Gagal ganti foto");
    } finally {
      setFotoLoading(false);
    }
  }

  const onChange = (k: string, v: string) => setForm((s) => ({ ...s, [k]: v }));
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    if (f) setPreview(URL.createObjectURL(f));
    else setPreview(null);
  };

  const hasMasterChange =
    form.namaPohon !== pohon.namaPohon ||
    form.varietas !== pohon.varietas ||
    form.lokasiBlok !== pohon.lokasiBlok ||
    form.tanggalTanam !== pohon.tanggalTanam ||
    form.koordinat !== pohon.koordinat ||
    form.status !== pohon.status;
  const hasSnapshotChange =
    form.pemupukan !== pohon.pemupukan ||
    form.pengobatan !== pohon.pengobatan;
  // hasilPanen ikut payload master -> API hanya KOREKSI panen terakhir, tidak tambah baris
  const hasPanenChange = form.hasilPanen !== pohon.hasilPanen;
  const hasDimensiChange =
    (form.tinggiM || "") !== (pohon.tinggiM || "") ||
    (form.lingkarBatangCm || "") !== (pohon.lingkarBatangCm || "") ||
    (form.phTanah || "") !== (pohon.phTanah || "");

  async function submitAll(e: React.FormEvent) {
    e.preventDefault();
    if (!hasMasterChange && !hasSnapshotChange && !hasPanenChange && !hasDimensiChange) {
      setErr("Tidak ada perubahan — ubah field dulu");
      return;
    }
    setLoading(true);
    setMsg(null);
    setErr(null);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";
      // 1. Master (varietas/blok/tanggal/koordinat/nama/status + koreksi hasilPanen + dimensi)
      if (hasMasterChange || hasPanenChange || hasDimensiChange) {
        const payload: PohonMasterPayload = {};
        if (form.namaPohon !== pohon.namaPohon) payload.namaPohon = form.namaPohon || null;
        if (form.varietas !== pohon.varietas) payload.varietas = form.varietas;
        if (form.lokasiBlok !== pohon.lokasiBlok) payload.lokasiBlok = form.lokasiBlok;
        if (form.tanggalTanam !== pohon.tanggalTanam) payload.tanggalTanam = form.tanggalTanam;
        if (form.koordinat !== pohon.koordinat) payload.koordinat = form.koordinat || null;
        if (form.status !== pohon.status) payload.status = form.status;
        // Koreksi panen: API master hanya ubah baris panen TERAKHIR, tidak tambah baru
        if (hasPanenChange) payload.hasilPanen = form.hasilPanen === "" ? null : Number(form.hasilPanen);
        if ((form.tinggiM || "") !== (pohon.tinggiM || "")) payload.tinggiM = form.tinggiM === "" ? null : Number(form.tinggiM);
        if ((form.lingkarBatangCm || "") !== (pohon.lingkarBatangCm || "")) payload.lingkarBatangCm = form.lingkarBatangCm === "" ? null : Number(form.lingkarBatangCm);
        if ((form.phTanah || "") !== (pohon.phTanah || "")) payload.phTanah = form.phTanah === "" ? null : Number(form.phTanah);
        const res = await fetch(`/api/pohon/${pohon.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        const j = await res.json();
        if (!res.ok) throw new Error(j.message || j.error || "Gagal update master");
      }
      // 2. Snapshot lapangan (pemupukan/pengobatan) — tanpa hasilPanen agar tidak catat panen baru
      if (hasSnapshotChange) {
        const payload: LapanganSnapshotPayload = {};
        if (form.pemupukan !== pohon.pemupukan) payload.pemupukan = form.pemupukan || null;
        if (form.pengobatan !== pohon.pengobatan) payload.pengobatan = form.pengobatan || null;
        // status sudah handle di master, tapi jika hanya snapshot change tanpa master status, tetap kirim jika beda
        if (!hasMasterChange && !hasPanenChange && form.status !== pohon.status) payload.status = form.status;
        if (Object.keys(payload).length > 0) {
          const res2 = await fetch(`/api/pohon/${pohon.id}/lapangan`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify(payload),
          });
          const j2 = await res2.json();
          if (!res2.ok) throw new Error(j2.message || "Gagal update snapshot lapangan");
        }
      }
      setMsg("Berhasil — semua perubahan tersimpan");
      setTimeout(() => router.push("/perkebunan/pohon"), 900);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal menyimpan perubahan");
    } finally {
      setLoading(false);
    }
  }

  async function submitRiwayat(e: React.FormEvent) {
    e.preventDefault();
    setRLoading(true);
    setRMsg(null);
    try {
      const token = localStorage.getItem("token") || "";
      if (!gejala.trim() || gejala.trim().length < 5) throw new Error("Gejala minimal 5 huruf");
      if (!tindakan.trim() || tindakan.trim().length < 5) throw new Error("Tindakan minimal 5 huruf");
      const fd = new FormData();
      fd.set("gejala", gejala.trim());
      fd.set("tindakan", tindakan.trim());
      if (tanggalCek) fd.set("tanggalCek", tanggalCek);
      if (file) fd.set("foto", file);
      const res = await fetch(`/api/pohon/${pohon.id}/riwayat`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message || "Gagal simpan riwayat");
      setRMsg("Riwayat berhasil ditambahkan");
      setGejala("");
      setTindakan("");
      setFile(null);
      setPreview(null);
      if (fileRef.current) fileRef.current.value = "";
      setTimeout(() => window.location.reload(), 700);
    } catch (e) {
      setRMsg(e instanceof Error ? e.message : "Gagal simpan riwayat");
    } finally {
      setRLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* DATA POHON */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Pencil className="h-4 w-4 text-slate-700" /> Data Pohon — {pohon.id}
          </CardTitle>
          <CardDescription>ID tidak bisa diubah.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitAll} className="space-y-6">
            <div className="space-y-2">
              <Label>ID Pohon (read-only)</Label>
              <Input value={pohon.id} disabled className="font-mono bg-slate-50" />
            </div>

            <div>
              <div className="text-xs font-semibold tracking-widest text-slate-500 mb-2">IDENTITAS</div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Nama Pohon</Label>
                  <Input value={form.namaPohon} onChange={(e) => onChange("namaPohon", e.target.value)} placeholder="Pohon Durian 001" />
                </div>
                <div className="space-y-2">
                  <Label>Varietas *</Label>
                  <Input value={form.varietas} onChange={(e) => onChange("varietas", e.target.value)} required />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 mt-4">
                <div className="space-y-2">
                  <Label>Blok *</Label>
                  {blokList.length > 0 ? (
                    <Select value={form.lokasiBlok} onChange={(e) => onChange("lokasiBlok", e.target.value)} required>
                      {blokList.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                      {!blokList.includes(form.lokasiBlok) && <option value={form.lokasiBlok}>{form.lokasiBlok}</option>}
                    </Select>
                  ) : (
                    <Input value={form.lokasiBlok} onChange={(e) => onChange("lokasiBlok", e.target.value)} required />
                  )}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 mt-4">
                <div className="space-y-2">
                  <Label>Tanggal Tanam *</Label>
                  <Input type="date" value={form.tanggalTanam} onChange={(e) => onChange("tanggalTanam", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>Koordinat</Label>
                  <Input value={form.koordinat} onChange={(e) => onChange("koordinat", e.target.value)} placeholder="-2.983, 104.752" />
                </div>
              </div>
              <div className="space-y-2 mt-4">
                <Label>Status</Label>
                <Select value={form.status} onChange={(e) => onChange("status", e.target.value)}>
                  <option value="SEHAT">SEHAT</option>
                  <option value="PERLU_PERHATIAN">PERLU PERHATIAN</option>
                  <option value="SAKIT">SAKIT</option>
                  <option value="MATI">MATI</option>
                </Select>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <div className="text-xs font-semibold tracking-widest text-slate-500 mb-3">DIMENSI & TANAH</div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Tinggi (m)</Label>
                  <Input type="number" step="0.01" min="0" max="30" inputMode="decimal" value={form.tinggiM || ""} onChange={(e) => onChange("tinggiM", e.target.value)} placeholder="1.80" />
                </div>
                <div className="space-y-2">
                  <Label>Lingkar (cm)</Label>
                  <Input type="number" step="0.1" min="0" max="500" inputMode="decimal" value={form.lingkarBatangCm || ""} onChange={(e) => onChange("lingkarBatangCm", e.target.value)} placeholder="45" />
                </div>
                <div className="space-y-2">
                  <Label>pH tanah</Label>
                  <Input type="number" step="0.1" min="0" max="14" inputMode="decimal" value={form.phTanah || ""} onChange={(e) => onChange("phTanah", e.target.value)} placeholder="6.5" />
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">Kecil (&lt;1.50m) / Sedang (1.50-4.00m) / Besar (&gt;4.00m) otomatis.</p>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <div className="flex items-center gap-2 mb-3">
                <Sprout className="h-4 w-4 text-emerald-700" />
                <div className="text-xs font-semibold tracking-widest text-slate-500">HASIL & PERAWATAN</div>
              </div>
              <div className="space-y-2">
                <Label>Hasil Panen (KG) — koreksi</Label>
                <Input type="number" step="0.1" min="0" inputMode="decimal" value={form.hasilPanen} onChange={(e) => onChange("hasilPanen", e.target.value)} placeholder="125.5" className="bg-white" />
                <p className="text-xs text-slate-400">
                  {panenTerakhir
                    ? <>Panen terakhir: <span className="font-semibold text-slate-600">{Number(panenTerakhir.kg).toLocaleString("id-ID")} KG • {new Date(panenTerakhir.tanggal).toLocaleDateString("id-ID")}</span> — edit di sini hanya memperbaiki data itu, tidak menambah baru. Kosongkan jika belum panen.</>
                    : "Belum ada panen tercatat — isi untuk mencatat pertama kali. Kosongkan jika belum panen."}
                </p>
              </div>
              <div className="space-y-2 mt-4">
                <Label>Pemupukan</Label>
                <Textarea value={form.pemupukan} onChange={(e) => onChange("pemupukan", e.target.value)} placeholder="NPK 2kg - 2026-01-15" rows={2} />
              </div>
              <div className="space-y-2">
                <Label>Pengobatan</Label>
                <Textarea value={form.pengobatan} onChange={(e) => onChange("pengobatan", e.target.value)} placeholder="Fungisida 2ml/L - Sehat" rows={2} />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Link href="/perkebunan/pohon" className="flex-1">
                <Button type="button" variant="outline" className="w-full rounded-full">
                  <ArrowLeft className="h-4 w-4" /> Kembali
                </Button>
              </Link>
              <Button type="submit" disabled={loading} className="flex-1 bg-slate-900 hover:bg-slate-800 rounded-full">
                {loading ? "Menyimpan..." : <><Save className="h-4 w-4" /> Simpan Semua</>}
              </Button>
            </div>
            {msg && (
              <div className="rounded-lg bg-green-50 border border-green-300 p-3 text-sm text-green-800 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" /> {msg}
              </div>
            )}
            {err && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{err}</div>}
          </form>
        </CardContent>
      </Card>

      {/* FOTO */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2"><Camera className="h-4 w-4" /> Foto</CardTitle>
          <CardDescription>Foto terbaru pohon + titik lokasi.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitFoto} className="space-y-4">
            {isRealFotoUrl(fotoUrl) ? (
              <img src={fotoUrl} alt="foto pohon" className="h-56 w-full object-cover rounded-xl border" />
            ) : (
              <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
                Belum ada foto
              </div>
            )}
            <div className="space-y-2">
              <Label>Ganti foto</Label>
              <Input ref={fotoRef} type="file" accept="image/*" onChange={onFoto} className="bg-white" />
              <p className="text-xs text-slate-500">Pilih kamera / galeri. Koordinat stamp ikut form koordinat terbaru.</p>
              {fotoPreview && <img src={fotoPreview} alt="preview" className="mt-2 h-48 w-full object-cover rounded-lg border" />}
            </div>
            <Button type="submit" disabled={fotoLoading} className="w-full bg-green-700 hover:bg-green-800 h-11 rounded-full">
              {fotoLoading ? "Mengupload..." : "Simpan Foto"}
            </Button>
            {fotoMsg && <div className="rounded-lg bg-slate-100 border p-3 text-sm text-slate-700">{fotoMsg}</div>}
          </form>
        </CardContent>
      </Card>

      {/* RIWAYAT ADMIN */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2"><Camera className="h-4 w-4" /> Tambah Riwayat</CardTitle>
          <CardDescription>Catat kondisi & tindakan.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitRiwayat} className="space-y-4">
            <div className="space-y-2">
              <Label>Tanggal Cek (opsional)</Label>
              <Input type="date" value={tanggalCek} onChange={(e) => setTanggalCek(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Gejala *</Label>
              <Textarea value={gejala} onChange={(e) => setGejala(e.target.value)} placeholder="Daun menguning..." rows={2} />
            </div>
            <div className="space-y-2">
              <Label>Tindakan *</Label>
              <Textarea value={tindakan} onChange={(e) => setTindakan(e.target.value)} placeholder="Semprot fungisida..." rows={2} />
            </div>
            <div className="space-y-2">
              <Label>Foto (opsional)</Label>
              <Input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="bg-white" />
              {preview && <img src={preview} alt="preview" className="mt-2 h-48 w-full object-cover rounded-lg border" />}
            </div>
            <Button type="submit" disabled={rLoading} className="w-full bg-slate-900 hover:bg-slate-800 h-11">
              {rLoading ? "Mengupload..." : <><Upload className="h-4 w-4" /> Simpan Riwayat</>}
            </Button>
            {rMsg && <div className="rounded-lg bg-slate-100 border p-3 text-sm text-slate-700">{rMsg}</div>}
          </form>
        </CardContent>
      </Card>

      {/* HISTORY */}
      <Card className="border-slate-100">
        <CardHeader>
          <CardTitle className="text-sm">Riwayat — {pohon.id}</CardTitle>
          <CardDescription>{riwayat.length} entri</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {riwayat.length === 0 ? (
            <div className="rounded-xl border border-dashed p-6 text-center text-sm text-slate-400">Belum ada riwayat</div>
          ) : (
            riwayat.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-100 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{new Date(r.tanggalCek).toLocaleDateString("id-ID")} • {r.petugasNama}</span>
                  {r.fotoUrl && <a href={r.fotoUrl} target="_blank" className="font-medium text-slate-900 hover:underline">Foto →</a>}
                </div>
                <div className="mt-2 text-sm font-medium text-slate-900">{r.gejala}</div>
                <div className="text-xs text-slate-500">→ {r.tindakan}</div>
                {r.fotoUrl && <img src={r.fotoUrl} alt="foto" className="mt-3 h-36 w-full object-cover rounded-xl" />}
              </div>
            ))
          )}
          <div className="flex gap-2">
            <Link href="/perkebunan/pohon" className="flex-1"><Button variant="outline" className="w-full rounded-full">Kembali ke Data Pohon</Button></Link>
            <Link href="/perkebunan/riwayat" className="flex-1"><Button variant="outline" className="w-full rounded-full">Log Global</Button></Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
