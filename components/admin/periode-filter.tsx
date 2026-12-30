"use client";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  PERIODE_FILTER_OPTIONS,
  rentangPeriode,
  type PeriodeFilterValue,
} from "@/lib/periode-filter";

function DateField({
  label,
  value,
  onChange,
  ariaLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <Input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full min-w-0 px-2.5 pr-8 text-xs"
        aria-label={ariaLabel}
        title={ariaLabel}
      />
    </label>
  );
}

export function PeriodeFilter({
  value,
  onChange,
  error,
}: {
  value: PeriodeFilterValue;
  onChange: (value: PeriodeFilterValue) => void;
  error?: string;
}) {
  function gantiPeriode(periode: string) {
    if (periode === "custom") {
      onChange({ ...value, periode });
      return;
    }
    const range = rentangPeriode(periode);
    onChange(range ? { periode, ...range } : { ...value, periode });
  }

  function gantiTanggal(field: "dari" | "sampai", date: string) {
    onChange({ ...value, [field]: date, periode: "custom" });
  }

  return (
    <div className="w-full min-w-0">
      <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)]">
        <DateField
          label="Dari"
          value={value.dari}
          onChange={(date) => gantiTanggal("dari", date)}
          ariaLabel="Tanggal awal"
        />
        <DateField
          label="Sampai"
          value={value.sampai}
          onChange={(date) => gantiTanggal("sampai", date)}
          ariaLabel="Tanggal akhir"
        />
        <label className="col-span-2 block min-w-0 sm:col-span-1">
          <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Periode
          </span>
          <Select
            value={value.periode}
            onChange={(event) => gantiPeriode(event.target.value)}
            className="h-9 w-full text-xs"
            aria-label="Filter periode"
          >
            {PERIODE_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </label>
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
