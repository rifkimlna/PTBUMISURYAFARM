import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-3 bg-[#FDFCF8] px-4"
    >
      <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin text-green-700 motion-reduce:animate-none" />
      <span className="text-sm text-slate-600">Memuat halaman...</span>
    </div>
  );
}
