// Modul netral (tanpa "use client") agar bisa dipakai halaman server
// maupun komponen klien. Jangan impor React/komponen UI di sini.

export type TipeKontak = "PELANGGAN" | "SUPPLIER" | "KARYAWAN";

export type StatusKerja = "TETAP" | "TIDAK_TETAP" | "PENDUKUNG";
export type JenisKelaminKontak = "LAKI_LAKI" | "PEREMPUAN";

export const STATUS_KERJA_LABEL: Record<StatusKerja, string> = {
  TETAP: "Tetap",
  TIDAK_TETAP: "Tidak Tetap",
  PENDUKUNG: "Pendukung",
};

export const TIPE_KONTAK_LABEL: Record<TipeKontak, string> = {
  PELANGGAN: "Pelanggan",
  SUPPLIER: "Supplier",
  KARYAWAN: "Karyawan",
};

export const TIPE_KONTAK_LIST: TipeKontak[] = ["PELANGGAN", "SUPPLIER", "KARYAWAN"];

export type KontakFormValues = {
  nama: string;
  tipe: TipeKontak;
  perusahaan: string;
  email: string;
  noHp: string;
  noTelepon: string;
  alamat: string;
  catatan: string;
  // Khusus Karyawan (hanya dipakai bila tipe = KARYAWAN)
  kodeKaryawan: string;
  jabatan: string;
  statusKerja: StatusKerja | "";
  lokasiKerja: string;
  tanggalMasuk: string;
  gajiPokok: string;
  tanggalLahir: string;
  jenisKelamin: JenisKelaminKontak | "";
};

export type KontakDetail = KontakFormValues & { id: string };

export function emptyKontakForm(tipe: TipeKontak = "PELANGGAN"): KontakFormValues {
  return {
    nama: "",
    tipe,
    perusahaan: "",
    email: "",
    noHp: "",
    noTelepon: "",
    alamat: "",
    catatan: "",
    kodeKaryawan: "",
    jabatan: "",
    statusKerja: "",
    lokasiKerja: "",
    tanggalMasuk: "",
    gajiPokok: "",
    tanggalLahir: "",
    jenisKelamin: "",
  };
}

// Nilai ISO/date dari database -> value input type="date" (YYYY-MM-DD).
export function toDateInputValue(iso: string | Date | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Bentuk ringkas dari server (Date/Decimal dinormalisasi) -> nilai form.
export function kontakDetailToForm(k: {
  nama: string;
  tipe: KontakFormValues["tipe"];
  perusahaan?: string | null;
  email?: string | null;
  noHp?: string | null;
  noTelepon?: string | null;
  alamat?: string | null;
  catatan?: string | null;
  kodeKaryawan?: string | null;
  jabatan?: string | null;
  statusKerja?: string | null;
  lokasiKerja?: string | null;
  tanggalMasuk?: string | null;
  gajiPokok?: number | string | null;
  tanggalLahir?: string | null;
  jenisKelamin?: string | null;
}): KontakFormValues {
  const gajiStr =
    k.gajiPokok == null || (typeof k.gajiPokok === "string" && k.gajiPokok.trim() === "")
      ? ""
      : String(k.gajiPokok);
  return {
    nama: k.nama,
    tipe: k.tipe,
    perusahaan: k.perusahaan ?? "",
    email: k.email ?? "",
    noHp: k.noHp ?? "",
    noTelepon: k.noTelepon ?? "",
    alamat: k.alamat ?? "",
    catatan: k.catatan ?? "",
    kodeKaryawan: k.kodeKaryawan ?? "",
    jabatan: k.jabatan ?? "",
    statusKerja: (k.statusKerja as KontakFormValues["statusKerja"]) ?? "",
    lokasiKerja: k.lokasiKerja ?? "",
    tanggalMasuk: toDateInputValue(k.tanggalMasuk ?? null),
    gajiPokok: gajiStr,
    tanggalLahir: toDateInputValue(k.tanggalLahir ?? null),
    jenisKelamin: (k.jenisKelamin as KontakFormValues["jenisKelamin"]) ?? "",
  };
}

// Payload untuk API: string kosong dikirim sebagai null agar tersimpan rapi.
export function kontakPayload(form: KontakFormValues) {
  const emptyToNull = (v: string) => (v.trim() === "" ? null : v.trim());
  const isKaryawan = form.tipe === "KARYAWAN";
  return {
    nama: form.nama.trim(),
    tipe: form.tipe,
    perusahaan: emptyToNull(form.perusahaan),
    email: emptyToNull(form.email),
    noHp: emptyToNull(form.noHp),
    noTelepon: emptyToNull(form.noTelepon),
    alamat: emptyToNull(form.alamat),
    catatan: emptyToNull(form.catatan),
    // Field karyawan hanya dikirim untuk tipe Karyawan.
    ...(isKaryawan
      ? {
          kodeKaryawan: emptyToNull(form.kodeKaryawan)?.toUpperCase() ?? null,
          jabatan: emptyToNull(form.jabatan),
          statusKerja: form.statusKerja === "" ? null : form.statusKerja,
          lokasiKerja: emptyToNull(form.lokasiKerja),
          tanggalMasuk: emptyToNull(form.tanggalMasuk),
          gajiPokok: emptyToNull(form.gajiPokok),
          tanggalLahir: emptyToNull(form.tanggalLahir),
          jenisKelamin: form.jenisKelamin === "" ? null : form.jenisKelamin,
        }
      : {}),
  };
}
