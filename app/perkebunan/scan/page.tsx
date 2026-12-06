"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { QrScanner } from "@/components/features/scan/qr-scanner";
import { ScanLine } from "lucide-react";

export default function PerkebunanScanPage() {
  return (
    <div className="min-h-[calc(100vh-60px)] bg-[#FDFCF8]">
      <div className="mx-auto max-w-md px-4 sm:px-6 py-10 sm:py-14">
        <Suspense fallback={<div className="text-sm text-slate-500">Memuat scanner...</div>}>
          <PerkebunanScanInner />
        </Suspense>
      </div>
    </div>
  );
}

function PerkebunanScanInner() {
  const router = useRouter();

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <ScanLine className="h-8 w-8 text-green-700 mx-auto" />
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Scan Pohon</h1>
        <p className="text-sm text-slate-500">Arahkan kamera ke QR di batang pohon</p>
      </div>

      <QrScanner
        scannerId="perkebunan-qr-reader"
        title="Kamera Scanner"
        description="Scan QR → buka edit data pohon"
        submitLabel="Buka"
        accentButtonClass="bg-green-700 hover:bg-green-800"
        successMessage={(id) => `Terdeteksi ${id} — membuka...`}
        onDecode={(id) => router.push(`/perkebunan/pohon/${encodeURIComponent(id)}/edit`)}
        tips={[]}
      />
    </div>
  );
}