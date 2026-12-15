"use client";

import { useState } from "react";
import { CheckCircle2, Mail, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { COMPANY, waLink } from "@/lib/company";

export function KontakForm() {
  const [form, setForm] = useState({ nama: "", email: "", pesan: "" });
  const [sent, setSent] = useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nama = form.nama.trim();
    const subject = encodeURIComponent(`Pesan dari ${nama}`);
    const body = encodeURIComponent(`${form.pesan.trim()}\n\n— ${nama} (${form.email.trim()})`);
    setSent(true);
    window.location.href = `mailto:${COMPANY.email}?subject=${subject}&body=${body}`;
  }

  const waMessage =
    form.nama.trim() || form.pesan.trim()
      ? `Halo ${COMPANY.name}, saya ${form.nama.trim() || "(nama)"}. ${form.pesan.trim() || "Saya ingin bertanya."}`
      : `Halo ${COMPANY.name}, saya ingin bertanya.`;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <h2 className="text-lg font-semibold tracking-tight text-slate-900">Kirim Pesan</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Isi formulir lalu pilih kirim lewat email atau WhatsApp. Kami akan membalas secepatnya.
      </p>

      <form onSubmit={submit} className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="kontak-nama">Nama lengkap</Label>
          <Input
            id="kontak-nama"
            name="nama"
            required
            autoComplete="name"
            value={form.nama}
            onChange={(e) => setForm({ ...form, nama: e.target.value })}
            placeholder="Nama Anda"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="kontak-email">Email</Label>
          <Input
            id="kontak-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="nama@email.com"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="kontak-pesan">Pesan</Label>
          <Textarea
            id="kontak-pesan"
            name="pesan"
            required
            rows={5}
            value={form.pesan}
            onChange={(e) => setForm({ ...form, pesan: e.target.value })}
            placeholder="Tulis kebutuhan Anda, misalnya jumlah bibit atau rencana kunjungan."
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="submit" className="h-11 flex-1 rounded-full">
            <Mail aria-hidden="true" className="h-4 w-4" /> Kirim via Email
          </Button>
          <Button asChild variant="outline" className="h-11 flex-1 rounded-full">
            <a href={waLink(waMessage)} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" className="h-4 w-4" /> Kirim via WhatsApp
            </a>
          </Button>
        </div>

        <div role="status" aria-live="polite" className="min-h-5">
          {sent && (
            <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm leading-6 text-green-900">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Aplikasi email Anda sedang dibuka. Jika tidak terbuka, kirim langsung ke{" "}
                <a href={`mailto:${COMPANY.email}`} className="font-semibold underline underline-offset-4">
                  {COMPANY.email}
                </a>
                .
              </span>
            </div>
          )}
        </div>

        <p className="flex items-center gap-1.5 text-xs leading-5 text-slate-600">
          <Send aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          Pesan dikirim dari aplikasi email Anda sendiri; data tidak disimpan di situs ini.
        </p>
      </form>
    </div>
  );
}
