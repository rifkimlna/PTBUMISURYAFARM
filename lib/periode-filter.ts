export type PeriodeFilterValue = {
  periode: string;
  dari: string;
  sampai: string;
};

export const PERIODE_FILTER_OPTIONS = [
  { value: "hari-ini", label: "Hari ini" },
  { value: "kemarin", label: "Kemarin" },
  { value: "pekan-ini", label: "Pekan ini" },
  { value: "pekan-lalu", label: "Pekan lalu" },
  { value: "bulan-ini", label: "Bulan ini" },
  { value: "bulan-lalu", label: "Bulan lalu" },
  { value: "kuartal-ini", label: "Kuartal ini" },
  { value: "kuartal-lalu", label: "Kuartal lalu" },
  { value: "tahun-ini", label: "Tahun ini" },
  { value: "tahun-lalu", label: "Tahun lalu" },
  { value: "custom", label: "Custom" },
] as const;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function toYMD(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayYMD() {
  return toYMD(new Date());
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function ymdToDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

export function rentangPeriode(periode: string, ref = new Date()): { dari: string; sampai: string } | null {
  const today = startOfDay(ref);

  switch (periode) {
    case "hari-ini":
      return { dari: toYMD(today), sampai: toYMD(today) };
    case "kemarin": {
      const yesterday = addDays(today, -1);
      return { dari: toYMD(yesterday), sampai: toYMD(yesterday) };
    }
    case "pekan-ini": {
      const offset = (today.getDay() + 6) % 7;
      const start = addDays(today, -offset);
      return { dari: toYMD(start), sampai: toYMD(addDays(start, 6)) };
    }
    case "pekan-lalu": {
      const offset = (today.getDay() + 6) % 7;
      const start = addDays(today, -offset - 7);
      return { dari: toYMD(start), sampai: toYMD(addDays(start, 6)) };
    }
    case "bulan-ini":
      return {
        dari: toYMD(new Date(ref.getFullYear(), ref.getMonth(), 1)),
        sampai: toYMD(new Date(ref.getFullYear(), ref.getMonth() + 1, 0)),
      };
    case "bulan-lalu":
      return {
        dari: toYMD(new Date(ref.getFullYear(), ref.getMonth() - 1, 1)),
        sampai: toYMD(new Date(ref.getFullYear(), ref.getMonth(), 0)),
      };
    case "kuartal-ini": {
      const quarter = Math.floor(ref.getMonth() / 3);
      const start = new Date(ref.getFullYear(), quarter * 3, 1);
      return {
        dari: toYMD(start),
        sampai: toYMD(new Date(start.getFullYear(), start.getMonth() + 3, 0)),
      };
    }
    case "kuartal-lalu": {
      const quarter = Math.floor(ref.getMonth() / 3) - 1;
      const start = new Date(ref.getFullYear(), quarter * 3, 1);
      return {
        dari: toYMD(start),
        sampai: toYMD(new Date(start.getFullYear(), start.getMonth() + 3, 0)),
      };
    }
    case "tahun-ini":
      return {
        dari: toYMD(new Date(ref.getFullYear(), 0, 1)),
        sampai: toYMD(new Date(ref.getFullYear(), 11, 31)),
      };
    case "tahun-lalu":
      return {
        dari: toYMD(new Date(ref.getFullYear() - 1, 0, 1)),
        sampai: toYMD(new Date(ref.getFullYear() - 1, 11, 31)),
      };
    case "harian":
      return { dari: toYMD(addDays(today, -29)), sampai: toYMD(today) };
    case "bulanan":
      return {
        dari: toYMD(new Date(ref.getFullYear(), ref.getMonth() - 11, 1)),
        sampai: toYMD(today),
      };
    default:
      return null;
  }
}

export function validasiRentang(
  filter: PeriodeFilterValue,
  options: { customValue?: string; maxDays?: number } = {}
): string | null {
  if (filter.periode !== (options.customValue ?? "custom")) return null;
  if (!filter.dari || !filter.sampai) {
    return "Isi tanggal awal dan tanggal akhir terlebih dahulu";
  }
  const start = ymdToDate(filter.dari);
  const end = ymdToDate(filter.sampai);
  if (!start || !end) return "Format tanggal tidak valid";
  if (end < start) return "Tanggal akhir tidak boleh lebih awal dari tanggal awal";
  const days = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  if (options.maxDays && days > options.maxDays) {
    return `Rentang tanggal maksimal ${options.maxDays} hari`;
  }
  return null;
}

export function buatQueryPeriode(
  filter: PeriodeFilterValue,
  options: { customValue?: string } = {}
) {
  const customValue = options.customValue ?? "custom";
  const params = new URLSearchParams({ periode: filter.periode });
  if (filter.periode === customValue) {
    params.set("dari", filter.dari);
    params.set("sampai", filter.sampai);
  }
  return params;
}

export function filterPeriodeAwal(periode = "bulan-ini"): PeriodeFilterValue {
  const range = rentangPeriode(periode);
  const fallback = todayYMD();
  return {
    periode,
    dari: range?.dari ?? fallback,
    sampai: range?.sampai ?? fallback,
  };
}
