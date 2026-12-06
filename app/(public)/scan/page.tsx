"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { QrScanner } from "@/components/features/scan/qr-scanner";
import { ScanLine } from "lucide-react";

// Halaman publik TAMU — tanpa login. Scan QR batang -> /pohon/[id] (publik).
export default function PublicScanPage() {
  return (
    <div className="min-h-[calc(100vh-60px)] bg-[#FDFCF8]">
      <div className="mx-auto max-w-md px-4 sm:px-6 py-10 sm:py-14">
        <Suspense fallback={<div className="text-sm text-slate-500">Memuat scanner...</div>}>
          <PublicScanInner />
        </Suspense>
      </div>
    </div>
  );
}

function PublicScanInner() {
  const router = useRouter();

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <ScanLine className="h-8 w-8 text-green-700 mx-auto" />
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Scan QR Pohon</h1>
      </div>

      <QrScanner
        scannerId="public-qr-reader"
        title="Kamera Scanner"
        description="Arahkan kamera ke QR PHN-XXX"
        submitLabel="Buka"
        accentButtonClass="bg-green-700 hover:bg-green-800"
        successMessage={(id) => `Terdeteksi ${id} — membuka...`}
        onDecode={(id) => router.push(`/pohon/${encodeURIComponent(id)}`)}
        tips={[]}
      />
    </div>
  );
}
