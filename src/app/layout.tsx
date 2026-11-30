import type { Metadata, Viewport } from "next";
import Navbar from "@/components/Navbar";
import { LanguageProvider } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: "AFCALINK Travel – Préinscription Étudiants",
  description:
    "Plateforme nationale de préinscription et d'accompagnement pour les études en Chine, au Canada et en France.",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.png?v=2",
    shortcut: "/favicon.png?v=2",
    apple: "/favicon.png?v=2",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B4A99",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <head>
        <link rel="icon" type="image/png" href="/favicon.png?v=2" />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <LanguageProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="bg-navy-900 text-slate-300 text-sm py-6 mt-12">
            <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              <p>© {new Date().getFullYear()} AFCALINK Travel – Cameroun</p>
              <p className="text-xs text-slate-400">
                Accompagnement académique &amp; bourses d&apos;études – Chine,
                Canada &amp; France
              </p>
            </div>
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
