import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trees, Wallet, Shield, ArrowRight } from "lucide-react";

const MODULES = [
  { title: "Perkebunan", desc: "Dashboard pertanian, pohon, QR, riwayat & panen.", href: "/perkebunan", icon: Trees, iconColor: "text-green-800", btnColor: "bg-green-700 hover:bg-green-800" },
  { title: "Keuangan", desc: "Kas, kontak, produk & aset.", href: "/keuangan", icon: Wallet, iconColor: "text-emerald-700", btnColor: "bg-emerald-700 hover:bg-emerald-800" },
];

export default function AdminIndex() {
  return (
    <div className="space-y-6 min-w-0">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <Shield className="h-5 w-5" /> Super Admin
        </h1>
        <p className="text-sm text-slate-500">Akses penuh — pilih modul.</p>
      </div>
      <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2">
        {MODULES.map((m) => (
          <Card key={m.href} className="border-slate-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <m.icon className={`h-5 w-5 ${m.iconColor}`} /> {m.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-slate-600">{m.desc}</p>
              <Link href={m.href} className="block">
                <Button className={`${m.btnColor} w-full sm:w-auto cursor-pointer`}>
                  Buka {m.title} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}