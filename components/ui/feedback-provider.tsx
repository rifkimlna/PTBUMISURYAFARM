"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type ConfirmOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

type ToastTone = "success" | "error" | "info";
type Toast = { id: number; message: string; tone: ToastTone };

type FeedbackContextValue = {
  confirm: (options: ConfirmOptions | string) => Promise<boolean>;
  notify: (message: string, tone?: ToastTone) => void;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error("useFeedback harus dipakai di dalam FeedbackProvider");
  }
  return ctx;
}

type PendingConfirm = ConfirmOptions & { resolve: (value: boolean) => void };

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const confirm = useCallback((options: ConfirmOptions | string) => {
    const opts: ConfirmOptions = typeof options === "string" ? { title: options } : options;
    return new Promise<boolean>((resolve) => {
      setPending({ ...opts, resolve });
    });
  }, []);

  const notify = useCallback((message: string, tone: ToastTone = "info") => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ id: Date.now(), message, tone });
    timerRef.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const settle = useCallback(
    (value: boolean) => {
      setPending((current) => {
        current?.resolve(value);
        return null;
      });
    },
    []
  );

  const value = useMemo(() => ({ confirm, notify }), [confirm, notify]);

  const destructive = pending?.destructive ?? true;
  const tone = toast?.tone ?? "info";

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <Dialog open={pending !== null} onOpenChange={(open) => !open && settle(false)}>
        {pending && (
          <DialogContent className="sm:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
            <DialogHeader>
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    destructive ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"
                  }`}
                >
                  <AlertTriangle aria-hidden="true" className="h-5 w-5" />
                </span>
                <div className="min-w-0 pt-0.5">
                  <DialogTitle>{pending.title}</DialogTitle>
                </div>
              </div>
              <DialogDescription className="pt-2">
                {pending.description ?? "Tindakan ini akan langsung dijalankan."}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col-reverse justify-end gap-2 pt-4 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => settle(false)}
              >
                {pending.cancelLabel ?? "Batal"}
              </Button>
              <Button
                type="button"
                variant={destructive ? "destructive" : "default"}
                className="rounded-full"
                onClick={() => settle(true)}
              >
                {pending.confirmLabel ?? (destructive ? "Ya, Hapus" : "Lanjutkan")}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[130] flex justify-center px-4"
      >
        {toast && (
          <div
            key={toast.id}
            role={tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex max-w-md items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm shadow-lg ${
              tone === "success"
                ? "border-green-200 bg-green-50 text-green-900"
                : tone === "error"
                  ? "border-red-200 bg-red-50 text-red-900"
                  : "border-slate-700 bg-slate-900 text-white"
            }`}
          >
            {tone === "success" ? (
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            ) : tone === "error" ? (
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span className="min-w-0 flex-1 leading-5">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="-mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </FeedbackContext.Provider>
  );
}
