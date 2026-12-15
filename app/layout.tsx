import type { Metadata, Viewport } from "next";
import { Poppins, JetBrains_Mono } from "next/font/google";
import { FeedbackProvider } from "@/components/ui/feedback-provider";
import { COMPANY } from "@/lib/company";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DEFAULT_TITLE = "PT Bumi Surya Farm — Pertanian Presisi dari Hulu ke Hilir";
const DEFAULT_DESCRIPTION =
  "PT Bumi Surya Farm mengelola perkebunan dengan standar GAP dan organik, menghadirkan katalog bibit unggul serta traceability QR pohon tanpa aplikasi.";

export const metadata: Metadata = {
  metadataBase: new URL(COMPANY.siteUrl),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | PT Bumi Surya Farm",
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: COMPANY.name,
  keywords: [
    "PT Bumi Surya Farm",
    "bibit unggul",
    "katalog bibit",
    "perkebunan",
    "traceability pohon",
    "scan QR pohon",
    "pertanian presisi",
  ],
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: COMPANY.siteUrl,
    siteName: COMPANY.name,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#15803d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${poppins.variable} ${jetbrainsMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-hidden bg-[#FCFCFD] font-sans text-slate-900">
        <FeedbackProvider>{children}</FeedbackProvider>
      </body>
    </html>
  );
}
