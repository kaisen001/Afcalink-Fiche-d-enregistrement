import type { Metadata, Viewport } from "next";
import SiteChrome from "@/components/SiteChrome";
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
          <SiteChrome>{children}</SiteChrome>
        </LanguageProvider>
      </body>
    </html>
  );
}
