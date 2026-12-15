import type { Metadata } from "next";
import { MapPin, Phone, Mail, MessageCircle, ExternalLink } from "lucide-react";
import { PageHero } from "@/components/public/page-hero";
import { KontakForm } from "@/components/public/kontak-form";
import { COMPANY, waLink } from "@/lib/company";

export const metadata: Metadata = {
  title: "Kontak",
  description:
    "Hubungi PT Bumi Surya Farm untuk informasi bibit, ketersediaan stok, kerja sama, atau kunjungan kebun. Alamat, WhatsApp, email, dan peta lokasi.",
};

const kontak = [
  {
    icon: MapPin,
    label: "Alamat",
    value: COMPANY.address,
    href: COMPANY.mapsUrl,
    external: true,
  },
  {
    icon: Phone,
    label: "WhatsApp",
    value: COMPANY.whatsappDisplay,
    href: waLink("Halo PT Bumi Surya Farm, saya ingin bertanya."),
    external: true,
  },
  {
    icon: Mail,
    label: "Email",
    value: COMPANY.email,
    href: `mailto:${COMPANY.email}`,
    external: false,
  },
];

export default function KontakPage() {
  return (
    <>
      <PageHero
        eyebrow="Kontak"
        title="Hubungi Kami"
        description="Punya pertanyaan tentang bibit, stok, kerja sama, atau ingin berkunjung ke kebun? Tim kami siap membantu."
      />

      <section className="bg-[#FDFCF8]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_1.1fr] lg:gap-10 lg:px-8">
          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">Informasi Kontak</h2>
              <ul className="mt-4 space-y-4">
                {kontak.map((k) => (
                  <li key={k.label} className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-800">
                      <k.icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium uppercase tracking-wide text-slate-600">{k.label}</div>
                      <a
                        href={k.href}
                        {...(k.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="mt-1 inline-flex break-words rounded-sm text-sm font-medium text-slate-900 underline-offset-4 transition-colors hover:text-green-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
                      >
                        {k.value}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-col gap-2 border-t border-slate-200 pt-5 sm:flex-row">
                <a
                  href={waLink("Halo PT Bumi Surya Farm, saya ingin bertanya.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
                >
                  <MessageCircle aria-hidden="true" className="h-4 w-4" /> Chat WhatsApp
                </a>
                <a
                  href={COMPANY.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
                >
                  <ExternalLink aria-hidden="true" className="h-4 w-4" /> Buka di Google Maps
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
              <iframe
                title="Peta lokasi PT Bumi Surya Farm di Google Maps"
                src={COMPANY.mapsEmbedUrl}
                className="aspect-video h-full w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          <KontakForm />
        </div>
      </section>
    </>
  );
}
