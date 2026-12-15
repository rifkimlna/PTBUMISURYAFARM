import { PageHero } from "@/components/public/page-hero";

export default function BibitLoading() {
  return (
    <>
      <PageHero
        eyebrow="Produk"
        title="Katalog Bibit"
        description="Bibit unggul berkualitas, siap tanam untuk lahan Anda."
      />
      <div
        role="status"
        aria-live="polite"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <span className="sr-only">Memuat katalog bibit...</span>
        <div aria-hidden="true" className="space-y-6">
          <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white motion-reduce:animate-none" />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white motion-reduce:animate-none"
              >
                <div className="aspect-square w-full animate-pulse bg-slate-100 motion-reduce:animate-none" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                  <div className="h-5 w-20 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                  <div className="h-8 w-full animate-pulse rounded-full bg-slate-100 motion-reduce:animate-none" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
