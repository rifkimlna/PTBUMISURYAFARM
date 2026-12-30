"use client";

import { useEffect, useRef } from "react";
import { validasiRentang } from "./periode-filter";

type FilterLike = { periode: string } & Record<string, unknown>;

function ambilRentang(filter: FilterLike) {
  if (typeof filter.dari === "string" || typeof filter.sampai === "string") {
    return {
      dari: typeof filter.dari === "string" ? filter.dari : "",
      sampai: typeof filter.sampai === "string" ? filter.sampai : "",
    };
  }
  if (typeof filter.tanggalAwal === "string" || typeof filter.tanggalAkhir === "string") {
    return {
      dari: typeof filter.tanggalAwal === "string" ? filter.tanggalAwal : "",
      sampai: typeof filter.tanggalAkhir === "string" ? filter.tanggalAkhir : "",
    };
  }
  const tanggal = typeof filter.tanggal === "string" ? filter.tanggal : "";
  return { dari: tanggal, sampai: tanggal };
}

function kunciFilter(filter: FilterLike, customValue: string) {
  return `${customValue}\u0000${JSON.stringify(filter)}`;
}

export function useAutoApplyFilter<T extends { periode: string }>(
  draft: T,
  applied: T,
  setApplied: (value: T) => void,
  setFilterError: (value: string) => void,
  customValue = "custom"
) {
  const lastAppliedKey = useRef(kunciFilter(applied as FilterLike, customValue));

  useEffect(() => {
    const key = kunciFilter(draft as FilterLike, customValue);
    if (key === lastAppliedKey.current) {
      setFilterError("");
      return;
    }

    const rentang = ambilRentang(draft as FilterLike);
    const error = validasiRentang(
      { periode: draft.periode, dari: rentang.dari, sampai: rentang.sampai },
      { customValue }
    );
    if (error) {
      setFilterError(error);
      return;
    }

    setFilterError("");
    lastAppliedKey.current = key;
    setApplied(draft);
  }, [draft, setApplied, setFilterError, customValue]);
}
