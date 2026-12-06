"use client";

import { useState } from "react";
import { MapPin, Phone, Mail } from "lucide-react";

export default function KontakPage() {
  const [form, setForm] = useState({ nama: "", email: "", pesan: "" });
  const [sent, setSent] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const subject = encodeURIComponent(`Pesan dari ${form.nama}`);
    const body = encodeURIComponent(`${form.pesan}\n\n— ${form.nama} (${form.email})`);
    window.location.href = `mailto:info@ptbumisurya.id?subject=${subject}&body=${body}`;
    setSent(true);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 sm:py-16">
      <div className="mb-8">
        <span className="inline-block rounded-md bg-green-700 px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] text-white">KONTAK</span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-slate-900">Hubungi Kami</h1>
        <p className="mt-2 text-sm text-slate-600">Kirim pesan atau kunjungi lokasi kami.</p>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-6">
          <ul className="space-y-4 text-sm text-slate-700">
            <li className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-green-700 mt-0.5" />
              <span>Jl. Perkebunan Raya No. 1, Indonesia</span>
            </li>
            <li className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-green-700" />
              <a href="tel:+6281200000000" className="hover:text-green-800">+62 812-0000-0000</a>
            </li>
            <li className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-green-700" />
              <a href="mailto:info@ptbumisurya.id" className="hover:text-green-800">info@ptbumisurya.id</a>
            </li>
          </ul>
          <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-video">
            <iframe title="Lokasi" src="https://www.google.com/maps?q=-2.983,104.752&z=14&output=embed" className="h-full w-full" loading="lazy" />
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nama</label>
            <input
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="w-full h-11 rounded-xl border border-slate-200 px-3 focus:border-green-700 focus:ring-2 focus:ring-green-700/20 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full h-11 rounded-xl border border-slate-200 px-3 focus:border-green-700 focus:ring-2 focus:ring-green-700/20 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Pesan</label>
            <textarea
              required
              rows={5}
              value={form.pesan}
              onChange={(e) => setForm({ ...form, pesan: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-green-700 focus:ring-2 focus:ring-green-700/20 outline-none resize-none"
            />
          </div>
          <button type="submit" className="w-full h-11 rounded-xl bg-green-800 text-white font-medium hover:bg-green-900 transition">
            {sent ? "Membuka email..." : "Kirim Pesan"}
          </button>
          <p className="text-xs text-slate-500">Pesan akan dikirim melalui aplikasi email Anda.</p>
        </form>
      </div>
    </div>
  );
}