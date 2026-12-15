"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowUpRight, MessageCircle, Search, Sprout, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatRupiah } from "@/lib/utils";
import { fotoBibit, waPesanBibit, type KatalogBibit } from "@/lib/katalog-bibit";
import { waLink } from "@/lib/company";

const statusClass = (status: KatalogBibit["status"]) =>
  status === "Habis"
    ? "bg-slate-600 text-white"
    : status === "Stok Menipis"
      ? "bg-amber-700 text-white"
      : "bg-green-700 text-white";

export function BibitCatalog({ items, error }: { items: KatalogBibit[]; error: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (b) =>
        b.nama.toLowerCase().includes(q) ||
        (b.keterangan ?? "").toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q)
    );
  }, [items, query]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
        <AlertTriangle aria-hidden="true" className="mx-auto h-8 w-8 text-amber-700" />
        <h2 className="mt-3 text-base font-semibold text-amber-900">Katalog belum dapat dimuat</h2>
        <p className="mt-1 text-sm leading-6 text-amber-800">
          Terjadi kendala saat mengambil data bibit. Coba muat ulang, atau hubungi kami langsung.
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <Button type="button" onClick={() => router.refresh()} className="rounded-full bg-green-700 hover:bg-green-800">
            Coba lagi
          </Button>
          <Button
            asChild
            variant="outline"
            className="rounded-full border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
          >
            <a
              href={waLink("Halo PT Bumi Surya Farm, saya ingin menanyakan ketersediaan bibit.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle aria-hidden="true" className="h-4 w-4" /> Tanya via WhatsApp
            </a>
          </Button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <Sprout aria-hidden="true" className="mx-auto h-9 w-9 text-green-700" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">Belum ada bibit yang tersedia</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Katalog bibit sedang kosong. Hubungi kami untuk informasi ketersediaan terbaru.
        </p>
        <Button asChild className="mt-5 rounded-full bg-green-700 hover:bg-green-800">
          <a
            href={waLink("Halo PT Bumi Surya Farm, saya ingin menanyakan ketersediaan bibit.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle aria-hidden="true" className="h-4 w-4" /> Tanya via WhatsApp
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <label htmlFor="cari-bibit" className="block text-sm font-medium text-slate-800">
          Cari bibit
        </label>
        <div className="relative mt-2 max-w-xl">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          />
          <Input
            id="cari-bibit"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nama bibit, varietas, atau kode..."
            className="pl-10 pr-10"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-600" role="status" aria-live="polite">
          {query.trim()
            ? `Menampilkan ${filtered.length} dari ${items.length} bibit`
            : `${items.length} bibit tersedia dalam katalog`}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Search aria-hidden="true" className="mx-auto h-7 w-7 text-slate-500" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Tidak ada bibit yang cocok dengan &ldquo;{query.trim()}&rdquo;
          </p>
          <p className="mt-1 text-sm text-slate-600">Coba kata kunci lain atau lihat semua bibit.</p>
          <Button type="button" variant="outline" onClick={() => setQuery("")} className="mt-4 rounded-full">
            Hapus pencarian
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {filtered.map((b) => {
            const habis = b.status === "Habis";
            return (
              <article
                key={b.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <Link
                  href={`/bibit/${encodeURIComponent(b.id)}`}
                  className="flex flex-1 flex-col rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
                    <Image
                      src={fotoBibit(b)}
                      alt={b.nama}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                    <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900">{b.nama}</h2>
                    <span
                      className={`inline-flex w-fit items-center rounded-md px-2 py-0.5 text-xs font-bold tracking-wide ${statusClass(b.status)}`}
                    >
                      {b.status.toUpperCase()}
                    </span>
                    <div className="mt-auto pt-1 text-sm font-bold tabular-nums text-slate-900 sm:text-base">
                      Rp {formatRupiah(b.harga)}
                      <span className="text-xs font-normal text-slate-600">/{b.satuan}</span>
                    </div>
                    {habis ? (
                      <span className="flex items-center justify-center rounded-full bg-slate-100 py-2 text-xs font-semibold text-slate-600">
                        Stok Habis
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-1 rounded-full bg-green-700 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-green-800">
                        Lihat detail <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </Link>
                {!habis && (
                  <div className="px-3 pb-3 sm:px-4 sm:pb-4">
                    <a
                      href={waPesanBibit(b.nama, b.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-green-200 bg-green-50 py-2 text-xs font-semibold text-green-800 transition-colors hover:bg-green-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
                    >
                      <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" /> Pesan via WhatsApp
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
