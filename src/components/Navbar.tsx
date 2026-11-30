"use client";

import Link from "next/link";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLanguage } from "@/lib/i18n";

export default function Navbar() {
  const { lang } = useLanguage();

  return (
    <header className="bg-white text-navy-800 border-b border-slate-200 shadow-xs sticky top-0 z-40">
      <div className="max-w-5xl mx-auto px-4 h-20 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-3 font-bold text-xl tracking-tight"
        >
          <img
            src="/logo.jpg"
            alt="AFCALINK Travel"
            className="h-12 sm:h-16 w-auto object-contain"
          />
          <span className="hidden sm:inline font-extrabold tracking-tight text-navy-800">
            AFCA<span className="text-gold-600">LINK</span>{" "}
            <span className="text-navy-800">TRAVEL</span>
          </span>
        </Link>

        <nav className="flex items-center gap-3 text-sm font-medium">
          <LanguageSwitcher />
          <Link
            href="/inscription"
            className="rounded-lg bg-navy-800 px-4 py-2 text-white font-semibold hover:bg-navy-700 transition-colors"
          >
            {lang === "fr" ? "Préinscription" : "Pre-register"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
