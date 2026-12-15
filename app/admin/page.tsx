import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trees, Wallet, Shield, ArrowRight } from "lucide-react";

const MODULES = [
  {
    title: "Perkebunan",
    desc: "Dashboard pertanian, pohon, QR, riwayat & panen.",
    href: "/perkebunan",
    icon: Trees,
    iconColor: "text-green-800 bg-green-100",
  },
  {
    title: "Keuangan",
    desc: "Kas, kontak, produk & aset.",
    href: "/keuangan",
    icon: Wallet,
    iconColor: "text-emerald-800 bg-emerald-100",
  },
];

export default function AdminIndex() {
  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          <Shield aria-hidden="true" className="h-6 w-6 text-slate-700" /> Super Admin
        </h1>
        <p className="mt-1 text-sm text-slate-600">Akses penuh — pilih modul yang ingin dibuka.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
        {MODULES.map((m) => (
          <Card key={m.href}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2.5 text-base">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${m.iconColor}`}>
                  <m.icon aria-hidden="true" className="h-5 w-5" />
                </span>
                {m.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-6 text-slate-600">{m.desc}</p>
              <Button asChild className="w-full rounded-full sm:w-auto">
                <Link href={m.href}>
                  Buka {m.title} <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
