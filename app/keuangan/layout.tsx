import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/app-shell";

export const metadata: Metadata = {
  title: "Keuangan",
  robots: { index: false, follow: false },
};

export default function KeuanganLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell module="keuangan">
      <div data-keuangan-scope className="contents">
        {children}
      </div>
    </AdminShell>
  );
}
