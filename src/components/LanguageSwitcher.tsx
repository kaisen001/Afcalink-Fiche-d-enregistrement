"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useLanguage, type Lang } from "@/lib/i18n";

const OPTIONS: { code: Lang; label: string; short: string; flag: string }[] = [
  { code: "fr", label: "Français", short: "FR", flag: "/flags/fr.png" },
  { code: "en", label: "English", short: "EN", flag: "/flags/en.png" },
];

export default function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const current = OPTIONS.find((o) => o.code === lang) ?? OPTIONS[0];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-800 hover:bg-slate-50 transition-colors"
        aria-label={lang === "fr" ? "Choisir la langue" : "Choose language"}
      >
        <img
          src={current.flag}
          alt={current.label}
          className="h-3.5 w-5 rounded-[2px] object-cover border border-slate-200"
        />
        <span>{current.short}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-36 rounded-xl border border-slate-200 bg-white py-1 shadow-lg z-50">
          {OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => {
                setLang(opt.code);
                setOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-left hover:bg-slate-50 transition-colors ${
                opt.code === lang
                  ? "bg-slate-50 text-navy-800 font-bold"
                  : "text-slate-700"
              }`}
            >
              <img
                src={opt.flag}
                alt={opt.label}
                className="h-3.5 w-5 rounded-[2px] object-cover border border-slate-200"
              />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
