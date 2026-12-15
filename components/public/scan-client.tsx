"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { QrScanner } from "@/components/features/scan/qr-scanner";

export function ScanClient() {
  const router = useRouter();

  return (
    <Suspense
      fallback={
        <div role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Memuat pemindai...
        </div>
      }
    >
      <QrScanner
        scannerId="public-qr-reader"
        title="Kamera Pemindai"
        description="Arahkan kamera ke QR pada label pohon (format PHN-XXX)."
        submitLabel="Buka"
        accentButtonClass="bg-green-700 hover:bg-green-800"
        successMessage={(id) => `Terdeteksi ${id} — membuka halaman pohon...`}
        onDecode={(id) => router.push(`/pohon/${encodeURIComponent(id)}`)}
        tips={[]}
      />
    </Suspense>
  );
}
