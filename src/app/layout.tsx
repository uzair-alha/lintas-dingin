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
  title: "Lintas Dingin: Distribusi & Armada Berpendingin B2B",
  description:
    "Layanan logistik rantai dingin untuk restoran, ritel pangan, dan supplier bahan segar lintas kota di Indonesia. Pantau kelas suhu, armada reefer, dan koridor rute.",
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
