import type { Metadata } from "next";
import { PageHero } from "@/components/public/page-hero";
import { KarirClient } from "@/components/public/karir-client";
import { CtaBand } from "@/components/public/cta-band";

export const metadata: Metadata = {
  title: "Karir",
  description:
    "Karir di PT Bumi Surya Farm — temukan lowongan pekerjaan dan magang di perkebunan berstandar GAP dan organik, lalu lamar langsung melalui situs.",
};

export default function KarirPage() {
  return (
    <>
      <PageHero
        eyebrow="Karir"
        title="Karir di Bumi Surya Farm"
        description="Tumbuh bersama kami di perkebunan berstandar GAP dan organik. Temukan posisi pekerjaan dan magang yang sesuai."
      />
      <section className="bg-[#FDFCF8]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <KarirClient />
        </div>
      </section>
      <CtaBand
        title="Punya pertanyaan tentang proses rekrutmen?"
        description="Hubungi tim kami untuk informasi lowongan, magang, atau kerja sama kemitraan."
      />
    </>
  );
}
