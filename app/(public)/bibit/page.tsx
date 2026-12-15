export const revalidate = 300;

import type { Metadata } from "next";
import { PageHero } from "@/components/public/page-hero";
import { BibitCatalog } from "@/components/public/bibit-catalog";
import { ambilKatalogBibit } from "@/lib/katalog-server";

export const metadata: Metadata = {
  title: "Katalog Bibit",
  description:
    "Katalog bibit unggul PT Bumi Surya Farm — durian, alpukat, jambu, dan komoditas lain siap tanam. Cek ketersediaan dan pesan via WhatsApp.",
};

export default async function BibitListPage() {
  const { items, error } = await ambilKatalogBibit();

  return (
    <>
      <PageHero
        eyebrow="Produk"
        title="Katalog Bibit"
        description="Bibit unggul berkualitas, siap tanam untuk lahan Anda. Cari bibit yang tersedia lalu lihat detail atau pesan langsung via WhatsApp."
      />
      <section className="bg-[#FDFCF8]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <BibitCatalog items={items} error={error} />
        </div>
      </section>
    </>
  );
}
