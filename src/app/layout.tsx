import type { Metadata } from "next";
import { A11yBoot } from "@/components/a11y-boot";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dashboard Tata Kelola Layanan Inklusif | UIN Syarif Hidayatullah Jakarta",
  description:
    "Sistem monitoring kinerja layanan inklusif berbasis AI bagi mahasiswa penyandang disabilitas di lingkungan UIN Syarif Hidayatullah Jakarta.",
  icons: {
    icon: "/uin-logo.png",
    shortcut: "/uin-logo.png",
    apple: "/uin-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-dvh bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#1E3A8A] selection:text-white">
        <a href="#main" className="skip-link">
          Lewati ke konten utama
        </a>
        <A11yBoot />
        {children}
      </body>
    </html>
  );
}
