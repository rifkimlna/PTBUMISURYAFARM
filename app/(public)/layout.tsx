import { PublicNavbar } from "@/components/public/navbar";
import { PublicFooter } from "@/components/public/footer";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FDFCF8] text-slate-900 antialiased selection:bg-green-800 selection:text-white">
      <a href="#konten" className="skip-link">
        Lewati ke konten utama
      </a>
      <PublicNavbar />
      <main id="konten" tabIndex={-1} className="flex-1 overflow-x-hidden focus:outline-none">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
