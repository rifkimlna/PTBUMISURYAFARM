"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[#FDFCF8] px-4 py-16">
      <div
        role="alert"
        className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-700">
          <AlertTriangle aria-hidden="true" className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
          Terjadi kendala saat memuat halaman
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Koneksi atau server mungkin sedang bermasalah. Coba muat ulang halaman ini. Jika masih gagal,
          hubungi tim kami.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-slate-500">Kode error: {error.digest}</p>
        )}
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button type="button" onClick={() => retry()} className="rounded-full">
            <RefreshCw aria-hidden="true" className="h-4 w-4" /> Coba lagi
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/">
              <Home aria-hidden="true" className="h-4 w-4" /> Ke Beranda
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
