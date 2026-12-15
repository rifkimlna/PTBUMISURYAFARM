import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Leaf, ScanLine, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFoundContent({ standalone = false }: { standalone?: boolean }) {
  const body = (
    <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 text-green-800">
        <Leaf aria-hidden="true" className="h-7 w-7" />
      </div>
      <p className="mt-5 font-mono text-xs font-semibold tracking-[0.2em] text-green-700">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Halaman tidak ditemukan</h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-600">
        Alamat yang Anda buka tidak tersedia atau sudah dipindahkan. Periksa kembali tautannya, atau mulai
        dari halaman berikut.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Button asChild className="rounded-full">
          <Link href="/">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Ke Beranda
          </Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/bibit">
            <Sprout aria-hidden="true" className="h-4 w-4" /> Katalog Bibit
          </Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/scan">
            <ScanLine aria-hidden="true" className="h-4 w-4" /> Scan QR
          </Link>
        </Button>
      </div>
    </div>
  );

  if (!standalone) return body;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FDFCF8] px-4 py-10">
      <Link
        href="/"
        className="mb-8 inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-4"
      >
        <Image
          src="/logo.png"
          alt="PT Bumi Surya Farm"
          width={400}
          height={77}
          priority
          className="h-9 w-auto max-w-[180px] object-contain"
        />
      </Link>
      {body}
    </div>
  );
}
