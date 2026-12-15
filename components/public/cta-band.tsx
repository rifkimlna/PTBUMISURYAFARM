import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { waLink } from "@/lib/company";

export function CtaBand({
  title = "Butuh bibit atau ingin berkunjung ke kebun?",
  description = "Tim kami siap membantu pertanyaan produk, ketersediaan stok, dan rencana kunjungan.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="rounded-3xl bg-green-800 px-6 py-10 text-center text-white sm:px-10 sm:py-12">
          <h2 className="mx-auto max-w-2xl text-xl font-bold leading-tight tracking-tight sm:text-3xl">
            {title}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-green-50 sm:text-base sm:leading-7">
            {description}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="bg-white text-green-800 hover:bg-green-50 focus-visible:ring-white"
            >
              <Link href="/kontak">Hubungi Kami</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/60 bg-transparent text-white hover:border-white hover:bg-white/10 hover:text-white focus-visible:ring-white"
            >
              <a
                href={waLink("Halo PT Bumi Surya Farm, saya ingin bertanya.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle aria-hidden="true" className="h-4 w-4" /> Chat WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
