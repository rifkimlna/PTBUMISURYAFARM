import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/app-shell";

export const metadata: Metadata = {
  title: "Perkebunan",
  robots: { index: false, follow: false },
};

export default function PerkebunanLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell module="perkebunan">{children}</AdminShell>;
}
