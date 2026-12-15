import type { NextConfig } from "next";

// Standalone hanya dipakai untuk deploy ArenHost lewat GitHub Actions.
// Build Vercel harus tetap default agar tidak kena ENOENT nft.json.
const isStandaloneBuild = process.env.BUILD_STANDALONE === "1";

const nextConfig: NextConfig = {
  ...(isStandaloneBuild ? { output: "standalone" as const } : {}),
// Fix ngrok "tidak bisa klik" -> HMR cross-origin blocked kalau via ngrok
  // Next 16: allowedDevOrigins harus include host ngrok, wildcard * di depan didukung
  allowedDevOrigins: [
    "192.168.56.1",
    "localhost",
    "127.0.0.1",
    "*.ngrok-free.app",
    "*.ngrok-free.dev",
    "*.ngrok.app",
    "*.ngrok.io",
    "*.trycloudflare.com",
    "*.loca.lt",
  ],
  async redirects() {
    return [
      { source: "/perkebunan/pohon/:id/lapangan", destination: "/perkebunan/pohon/:id/edit", permanent: false },
      { source: "/admin/pertanian/pohon/:id/lapangan", destination: "/perkebunan/pohon/:id/edit", permanent: false },
      { source: "/admin/pertanian", destination: "/perkebunan", permanent: false },
      { source: "/admin/pertanian/:path*", destination: "/perkebunan/:path*", permanent: false },
      { source: "/admin/keuangan", destination: "/keuangan/kas", permanent: false },
      { source: "/admin/keuangan/:path*", destination: "/keuangan/:path*", permanent: false },
      { source: "/admin/aset", destination: "/keuangan/aset", permanent: false },
      { source: "/admin/aset/:path*", destination: "/keuangan/aset/:path*", permanent: false },
      { source: "/admin/persediaan", destination: "/keuangan/produk", permanent: false },
      { source: "/admin/persediaan/:path*", destination: "/keuangan/produk", permanent: false },
      { source: "/keuangan/persediaan", destination: "/keuangan/produk", permanent: false },
      { source: "/petugas/login", destination: "/login", permanent: false },
    ];
  },
  // Allow ngrok / tunneling hosts + prevent layout break on external images
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: https: blob:",
      "connect-src 'self' wss: https:",
      "frame-src 'self' https://www.youtube-nocookie.com https://www.google.com https://maps.google.com",
      "frame-ancestors 'self'",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: csp },
          // Vercel dipakai sebagai mirror/preview; hindari duplikasi indeks SEO
          // dengan domain produksi ArenHost.
          ...(process.env.VERCEL ? [{ key: "X-Robots-Tag", value: "noindex" }] : []),
        ],
      },
      // Relax CSP for API routes (no inline scripts needed)
      {
        source: "/api/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'" },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "api.qrserver.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
    ],
  },
};

export default nextConfig;
