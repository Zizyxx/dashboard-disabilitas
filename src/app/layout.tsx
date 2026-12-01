import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dashboard Tata Kelola Layanan Inklusif | UIN Syarif Hidayatullah Jakarta",
  description:
    "Sistem monitoring kinerja layanan inklusif berbasis AI bagi mahasiswa penyandang disabilitas di lingkungan UIN Syarif Hidayatullah Jakarta.",
};

const A11Y_BOOT_SCRIPT = `
(function() {
  try {
    var raw = localStorage.getItem('a11y-prefs');
    if (!raw) return;
    var p = JSON.parse(raw);
    var root = document.documentElement;
    if (p.scale && [100, 112.5, 125, 150].indexOf(p.scale) !== -1) {
      root.style.fontSize = (16 * (p.scale / 100)) + 'px';
    }
    if (p.highContrast) root.classList.add('hc');
    if (p.focusStrong) root.classList.add('focus-strong');
    if (p.reduceMotion) root.classList.add('reduce-motion');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: A11Y_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#1E3A8A] selection:text-white">
        <a href="#main" className="skip-link">
          Lewati ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
