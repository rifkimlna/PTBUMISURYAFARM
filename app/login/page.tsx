"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Leaf, Eye, EyeOff } from "lucide-react";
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
        body: JSON.stringify({ email, password }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message || "Login gagal");
      const { token, user } = j.data;
      if (token) localStorage.setItem("token", token);
      if (user) localStorage.setItem("user", JSON.stringify(user));
      // redirect by role
      if (user.role === "PETUGAS_LAPANGAN") router.push("/petugas/scan");
      else if (user.role === "ADMIN_PERTANIAN") router.push("/perkebunan");
      else if (user.role === "ADMIN") router.push("/keuangan");
      else router.push("/admin");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Login gagal");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFCF8] px-4 py-8">
      <Card className="w-full max-w-sm border-slate-200 shadow-lg shadow-green-900/5 rounded-2xl">
        <CardHeader className="text-center pb-2 pt-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-green-800 text-white shadow-md">
            <Leaf className="h-6 w-6" />
          </div>
          <CardTitle className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            PT Bumi Surya Farm
          </CardTitle>
          <CardDescription className="text-slate-600 mt-1">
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
                className="h-11 border-slate-200 focus:border-green-700 focus:ring-green-700 rounded-xl"
                autoComplete="email"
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
                  placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                  required
                  className="h-11 border-slate-200 focus:border-green-700 focus:ring-green-700 rounded-xl pr-10"
                  autoComplete="current-password"
                />
                <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {err && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{err}</div>}
            <Button type="submit" disabled={loading} className="w-full bg-green-800 hover:bg-green-900 h-11 rounded-xl text-white font-medium">
              {loading ? "Memproses..." : "Masuk ke Dashboard"}
            </Button>
            <div className="flex justify-center pt-2">
              <Link href="/" className="text-xs text-slate-500 hover:text-green-800 hover:underline">
                â† Kembali ke Beranda
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
