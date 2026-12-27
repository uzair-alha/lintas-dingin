import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lintas-dingin.vercel.app"),
  title: "Lintas Dingin: Distribusi & Armada Berpendingin B2B",
  description:
    "Platform logistik rantai dingin B2B lengkap: company profile, portal pelacakan privat klien, dashboard operasional admin, aplikasi supir multi-kru, chat koordinasi, dan laporan audit PDF.",
  openGraph: {
    title: "Lintas Dingin: Platform Logistik Rantai Dingin B2B",
    description:
      "Kelola penawaran, penugasan multi-armada (2 supir per mobil), pelacakan suhu kabin, chat klien dan supir, serta unduh laporan audit PDF.",
    siteName: "Lintas Dingin",
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lintas Dingin: Platform Logistik Rantai Dingin B2B",
    description:
      "Portal pelacakan privat, dashboard operasional admin, aplikasi supir multi-kru, chat koordinasi, dan laporan audit PDF.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} scroll-smooth antialiased`}>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--ink)] font-sans selection:bg-[#0284c7]/15 selection:text-[#0a2239]">
        {children}
      </body>
    </html>
  );
}
