// Sumber tunggal data perusahaan untuk halaman publik.
// Ubah nilai di sini bila data resmi (nomor WA, email, alamat, domain) berubah.
export const COMPANY = {
  name: "PT Bumi Surya Farm",
  shortName: "Bumi Surya Farm",
  legalName: "PT Bumi Surya Farm",
  tagline: "Pertanian presisi, dari hulu ke hilir.",
  email: "info@bumisuryafarm.co.id",
  whatsapp: "628123456789",
  whatsappDisplay: "+62 812-3456-789",
  phone: "+628123456789",
  phoneDisplay: "+62 812-3456-789",
  address: "Jl. Perkebunan Raya No. 1, Indonesia",
  mapsQuery: "-2.983,104.752",
  mapsEmbedUrl: "https://www.google.com/maps?q=-2.983,104.752&z=14&output=embed",
  mapsUrl: "https://maps.google.com/?q=-2.983,104.752",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "https://ptbumisurya.id").replace(/\/$/, ""),
} as const;

export function waLink(message?: string) {
  const base = `https://wa.me/${COMPANY.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
