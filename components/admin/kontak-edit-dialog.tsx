"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Pencil } from "lucide-react";
import {
  emptyKontakForm,
  kontakPayload,
  KontakFormFields,
} from "@/components/admin/kontak-form";
import { kontakDetailToForm, type KontakDetail, type KontakFormValues } from "@/lib/kontak-form";

export type { KontakDetail } from "@/lib/kontak-form";

// Tombol + dialog Edit Kontak untuk halaman detail.
export function EditKontakButton({ kontak }: { kontak: KontakDetail }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<KontakFormValues>(emptyKontakForm());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const openEdit = () => {
    setForm(kontakDetailToForm(kontak));
    setMessage("");
    setOpen(true);
  };

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/kontak/${encodeURIComponent(kontak.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kontakPayload(form)),
      });
      const result = await response.json().catch(() => ({ message: "Gagal menyimpan perubahan" }));
      if (!response.ok) {
        const detail = Array.isArray((result as { errors?: { message: string }[] }).errors)
          ? (result as { errors: { message: string }[] }).errors.map((x) => x.message).join("; ")
          : null;
        throw new Error(detail || result.message || "Gagal menyimpan perubahan");
      }
      setOpen(false);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal menyimpan perubahan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button type="button" onClick={openEdit} className="cursor-pointer">
        <Pencil className="h-4 w-4" /> Edit Kontak
      </Button>
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setMessage(""); }}>
        <DialogContent onClose={() => setOpen(false)} className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit Kontak</DialogTitle>
            <DialogDescription>Perubahan tersimpan sebagai master data bersama.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveEdit} className="grid gap-4">
            <KontakFormFields form={form} setForm={setForm} />
            {message && <p className="text-sm text-red-600">{message}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
              <Button type="submit" disabled={saving}>{saving ? "Menyimpan..." : "Simpan Perubahan"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
