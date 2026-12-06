"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import { fotoBibit, waPesanBibit, BIBIT_CONTOH, type KatalogBibit } from "@/lib/katalog-bibit";
import { MessageCircle, Search } from "lucide-react";

type Item = KatalogBibit;

export default function BibitListPage() {
  const [bibit, setBibit] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/publik/bibit");
        const json = await res.json();
        const data = json?.data?.data ?? json?.data ?? [];
        setBibit(data.length ? data : BIBIT_CONTOH);
      } catch {
        setBibit(BIBIT_CONTOH);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bibit;
    return bibit.filter((b) => b.nama.toLowerCase().includes(q));
  }, [bibit, query]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Sidebar kiri */}
          <aside className="w-full lg:w-64 shrink-0">
            <div className="sticky top-4 rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 p-4">
              <h1 className="text-base font-bold text-slate-900">Katalog Bibit</h1>
              <p className="text-xs text-slate-500 mt-1">Bibit unggul, siap tanam.</p>

              <div className="mt-4 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari bibit..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-600/30"
                />
              </div>

              <div className="mt-4 text-xs text-slate-500">
                {loading ? "Memuat..." : `${filtered.length} dari ${bibit.length} bibit`}
              </div>
            </div>
          </aside>

          {/* Grid kanan */}
          <main className="flex-1 min-w-0">
            {loading ? (
              <div className="text-sm text-slate-500 py-12 text-center">Memuat katalog...</div>
            ) : filtered.length === 0 ? (
              <div className="text-sm text-slate-500 py-12 text-center">Tidak ada bibit ditemukan.</div>
            ) : (
              <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                {filtered.map((b) => {
                  const habis = b.status === "Habis";
                  return (
                    <Link key={b.id} href={`/bibit/${b.id}`} className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-100 transition-shadow hover:shadow-md">
                      <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
                        <img src={fotoBibit(b)} alt={b.nama} className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-300" />
                      </div>
                      <div className="flex flex-1 flex-col gap-1.5 p-3">
                        <h2 className="text-xs sm:text-sm font-semibold leading-snug text-slate-900 line-clamp-2">{b.nama}</h2>
                        <span
                          className={`inline-block w-fit rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white ${
                            habis ? "bg-slate-500" : b.status === "Stok Menipis" ? "bg-amber-600" : "bg-green-700"
                          }`}
                        >
                          {b.status.toUpperCase()}
                        </span>
                        <div className="text-sm font-bold text-slate-900">
                          Rp {formatRupiah(b.harga)}
                          <span className="text-[10px] font-normal text-slate-500">/{b.satuan}</span>
                        </div>
                        {habis ? (
                          <span className="block rounded-full bg-slate-100 py-1.5 text-center text-[11px] font-semibold text-slate-500">Stok Habis</span>
                        ) : (
                          <span className="flex items-center justify-center gap-1 rounded-full bg-green-700 py-1.5 text-[11px] font-semibold text-white transition-colors group-hover:bg-green-800">
                            <MessageCircle className="h-3 w-3" /> Pesan
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}