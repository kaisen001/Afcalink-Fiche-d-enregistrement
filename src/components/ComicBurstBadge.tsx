"use client";

import Link from "next/link";

export default function ComicBurstBadge({
  text = "CAMPAGNE GRAND NORD",
  href = "/inscription?campaign=NORD-2026-01",
}: {
  text?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className="group relative inline-flex items-center justify-center my-3 select-none"
    >
      {/* Radiating comic starburst rays */}
      <svg
        viewBox="0 0 320 110"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-6 -inset-y-4 w-[calc(100%+3rem)] h-[calc(100%+2rem)] animate-burst-rays"
      >
        <g stroke="#FFCA1A" strokeWidth="3.5" strokeLinecap="round">
          <line x1="20" y1="55" x2="2" y2="55" />
          <line x1="34" y1="22" x2="14" y2="8" />
          <line x1="34" y1="88" x2="14" y2="102" />
          <line x1="300" y1="55" x2="318" y2="55" />
          <line x1="286" y1="22" x2="306" y2="8" />
          <line x1="286" y1="88" x2="306" y2="102" />
          <line x1="110" y1="12" x2="102" y2="2" />
          <line x1="210" y1="12" x2="218" y2="2" />
          <line x1="110" y1="98" x2="102" y2="108" />
          <line x1="210" y1="98" x2="218" y2="108" />
        </g>
        <g fill="#FFFFFF">
          <polygon points="52,14 55,20 61,21 56,25 57,31 52,28 47,31 48,25 43,21 49,20" />
          <polygon points="268,78 271,84 277,85 272,89 273,95 268,92 263,95 264,89 259,85 265,84" />
        </g>
      </svg>

      {/* Main comic burst plaque */}
      <span
        className="animate-comic-burst relative inline-flex items-center gap-2 rounded-xl bg-gold-500 px-5 py-2 sm:px-7 sm:py-2.5 text-sm sm:text-lg font-black uppercase tracking-wider text-navy-900 border-[3px] border-navy-900 shadow-[5px_5px_0px_#083673] group-hover:scale-105 transition-transform"
      >
        <span className="inline-block h-2.5 w-2.5 rounded-full bg-navy-900 animate-ping" />
        <span>{text}</span>
      </span>
    </Link>
  );
}
