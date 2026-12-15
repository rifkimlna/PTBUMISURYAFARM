import type { Metadata } from "next";
import { AdminHubShell } from "@/components/admin/admin-hub-shell";

export const metadata: Metadata = {
  title: "Super Admin Hub",
  robots: { index: false, follow: false },
};

export default function AdminHubLayout({ children }: { children: React.ReactNode }) {
  return <AdminHubShell>{children}</AdminHubShell>;
}
