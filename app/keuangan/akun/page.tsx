"use client";
import { useEffect, useState } from "react";
import { Plus, Trash2, Edit, Shield, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback-provider";

type UserItem = {
  id: string;
  nama: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN_PERTANIAN" | "ADMIN" | "PETUGAS_LAPANGAN";
  createdAt: string;
};

const ROLES = ["SUPER_ADMIN", "ADMIN_PERTANIAN", "ADMIN", "PETUGAS_LAPANGAN"] as const;

const roleBadgeColor: Record<string, string> = {
  SUPER_ADMIN: "bg-red-700 text-white",
  ADMIN_PERTANIAN: "bg-green-700 text-white",
  ADMIN: "bg-blue-700 text-white",
  PETUGAS_LAPANGAN: "bg-amber-600 text-white",
};

export default function KeuanganAkunPage() {
  const { confirm, notify } = useFeedback();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);

  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<typeof ROLES[number]>("ADMIN_PERTANIAN");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const getToken = () => localStorage.getItem("token");

  const loadUsers = async () => {
    try {
      const res = await fetch("/api/keuangan/akun", {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const json = await res.json();
      if (json?.success) setUsers(json.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingUser(null);
    setNama("");
    setEmail("");
    setPassword("");
    setRole("ADMIN_PERTANIAN");
    setError("");
    setShowModal(true);
  };

  const openEdit = (u: UserItem) => {
    setEditingUser(u);
    setNama(u.nama);
    setEmail(u.email);
    setPassword("");
    setRole(u.role);
    setError("");
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const url = editingUser ? `/api/keuangan/akun/${editingUser.id}` : "/api/keuangan/akun";
      const method = editingUser ? "PATCH" : "POST";

      const payload: { nama: string; email: string; role: UserItem["role"]; password?: string } = { nama, email, role };
      if (!editingUser || password) {
        payload.password = password || "password123";
      }

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json?.success) {
        setShowModal(false);
        loadUsers();
      } else {
        setError(json?.message || "Gagal menyimpan akun");
      }
    } catch {
      setError("Gagal menyimpan akun");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const ok = await confirm({
      title: `Hapus akun ${name}?`,
      description: "Akun ini tidak akan bisa dipakai untuk login lagi.",
      confirmLabel: "Ya, Hapus",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/keuangan/akun/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const json = await res.json();
      if (json?.success) {
        loadUsers();
      } else {
        notify(json?.message || "Gagal menghapus", "error");
      }
    } catch {
      notify("Gagal menghapus", "error");
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-green-700" /> Kelola Akun & Login
          </h1>
          <p className="text-sm text-slate-500">Kelola pengguna sistem, hak akses, dan role login.</p>
        </div>
        <Button onClick={openCreate} className="bg-green-700 hover:bg-green-800 rounded-full cursor-pointer">
          <Plus className="h-4 w-4 mr-1" /> Tambah Akun
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500 py-8 text-center">Memuat data akun...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {users.map((u) => (
            <Card key={u.id} className="border-slate-200 flex flex-col">
              <CardContent className="flex flex-1 flex-col gap-3 py-4">
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{u.nama}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${roleBadgeColor[u.role] || "bg-slate-600 text-white"}`}>
                      {u.role}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{u.email}</p>
                  <p className="text-xs text-slate-500">Dibuat: {new Date(u.createdAt).toLocaleDateString("id-ID")}</p>
                </div>
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <Button variant="outline" size="sm" onClick={() => openEdit(u)} className="rounded-full flex-1 cursor-pointer text-xs">
                    <Edit className="h-3 w-3 mr-1" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleDelete(u.id, u.nama)} className="rounded-full text-red-600 hover:text-red-700 cursor-pointer text-xs">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {!users.length && <p className="py-8 text-center text-sm text-slate-500 sm:col-span-2 lg:col-span-3">Belum ada akun terdaftar.</p>}
        </div>
      )}

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {editingUser ? "Edit Akun" : "Tambah Akun Baru"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Nama Lengkap</Label>
                <Input value={nama} onChange={(e) => setNama(e.target.value)} required placeholder="ex: Budi Santoso" className="rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="ex: budi@bumisurya.com" className="rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <Label>Password {editingUser && "(Kosongkan jika tidak diubah)"}</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 6 karakter" className="rounded-lg" {...(!editingUser ? { required: true } : {})} />
              </div>
              <div className="space-y-1.5">
                <Label>Role Akses</Label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserItem["role"])}
                  className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm cursor-pointer"
                >
                  <option value="SUPER_ADMIN">SUPER_ADMIN (Full Akses)</option>
                  <option value="ADMIN_PERTANIAN">ADMIN_PERTANIAN</option>
                  <option value="ADMIN">ADMIN (Keuangan)</option>
                  <option value="PETUGAS_LAPANGAN">PETUGAS_LAPANGAN (Scan/Petugas)</option>
                </select>
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowModal(false)} className="rounded-full cursor-pointer">
                  Batal
                </Button>
                <Button type="submit" disabled={saving} className="bg-green-700 hover:bg-green-800 rounded-full cursor-pointer">
                  {saving ? "Menyimpan..." : "Simpan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
