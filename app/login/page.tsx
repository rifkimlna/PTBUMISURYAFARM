"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Leaf, Eye, EyeOff, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok || !j?.success) throw new Error(j?.message || "Login gagal. Periksa email dan password Anda.");
      const { token, user } = j.data ?? {};
      if (token) localStorage.setItem("token", token);
      if (user) localStorage.setItem("user", JSON.stringify(user));
      // redirect by role
      if (user?.role === "PETUGAS_LAPANGAN") router.push("/petugas/scan");
      else if (user?.role === "ADMIN_PERTANIAN") router.push("/perkebunan");
      else if (user?.role === "ADMIN") router.push("/keuangan");
      else router.push("/admin");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Login gagal");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FDFCF8] px-4 py-8">
      <div className="w-full max-w-sm">
        <Card className="w-full rounded-2xl border-slate-200 shadow-lg shadow-green-900/5">
          <CardHeader className="pb-2 pt-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-green-800 text-white shadow-md">
              <Leaf className="h-6 w-6" aria-hidden="true" />
            </div>
            <CardTitle className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              PT Bumi Surya Farm
            </CardTitle>
            <CardDescription className="mt-1 text-slate-600">
              Masuk ke sistem manajemen perkebunan
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={submit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-700">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@ptbst.id"
                  required
                  disabled={loading}
                  autoFocus
                  autoComplete="email"
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-700">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    required
                    disabled={loading}
                    autoComplete="current-password"
                    className="h-11 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
                    aria-pressed={show}
                    className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
                  >
                    {show ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
              {err && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {err}
                </div>
              )}
              <Button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="h-11 w-full rounded-xl bg-green-800 font-medium text-white hover:bg-green-900"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                {loading ? "Memproses..." : "Masuk ke Dashboard"}
              </Button>
              <div className="flex justify-center pt-1">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-green-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Kembali ke Beranda
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
