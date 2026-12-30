// Formatter khusus nilai keuangan agar nominal/kuantitas Decimal tidak
// dibulatkan ke integer. Jangan mengganti formatRupiah global: modul lain
// masih mengandalkan perilaku lamanya.

export function punyaMaksDuaDesimal(value: number): boolean {
  if (!Number.isFinite(value)) return false;
  return Math.abs(value * 100 - Math.round(value * 100)) <= 1e-6;
}

export function bulatkanDuaDesimal(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

const nominalFormater = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const nominalBulatFormater = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

const kuantitasFormater = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 2,
});

// Menerima Decimal Prisma (structurally: punya toNumber()).
type NilaiKeuangan = number | string | { toNumber(): number } | null | undefined;

function keAngka(value: NilaiKeuangan): number {
  if (value === null || value === undefined || value === "") return 0;
  let num: number;
  if (typeof value === "number") num = value;
  else if (typeof value === "string") num = Number(value);
  else num = value.toNumber();
  return Number.isFinite(num) ? num : 0;
}

// Contoh: 1500 -> "1.500,00", 1500.5 -> "1.500,50"
export function formatNominalDesimal(value: NilaiKeuangan): string {
  return nominalFormater.format(keAngka(value));
}

// Contoh: 1500.5 -> "Rp 1.500,50"
export function formatRupiahDesimal(value: NilaiKeuangan): string {
  const num = keAngka(value);
  return `${num < 0 ? "-" : ""}Rp ${nominalFormater.format(Math.abs(num))}`;
}

// Contoh: 123456789 -> "Rp 123.456.789"
export function formatRupiahBulat(value: NilaiKeuangan): string {
  const num = keAngka(value);
  const rounded = Math.round(num);
  return `${rounded < 0 ? "-" : ""}Rp ${nominalBulatFormater.format(Math.abs(rounded))}`;
}

// Contoh kuantitas transaksi: 1.5 -> "1,5", 1.25 -> "1,25"
export function formatKuantitas(value: NilaiKeuangan): string {
  return kuantitasFormater.format(keAngka(value));
}

export function isDesimalDuaAngka(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value) && punyaMaksDuaDesimal(value);
}
