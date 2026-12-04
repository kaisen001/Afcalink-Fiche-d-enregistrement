"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogIn } from "lucide-react";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === "/admin/login";

  if (isLogin) {
    return (
      <div className="min-h-screen bg-[linear-gradient(160deg,#083673_0%,#0b4a99_45%,#145bb3_100%)] flex flex-col">
        <div className="px-6 py-5 flex items-center gap-3">
          <img src="/logo.jpg" alt="AFCALINK Travel" className="h-12 w-auto rounded-md bg-white p-1" />
          <div className="text-white">
            <p className="text-sm font-semibold tracking-wide">AFCALINK Travel</p>
            <p className="text-xs text-white/70">Console d&apos;administration</p>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center px-4 pb-10">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.jpg"
              alt="AFCALINK Travel"
              className="h-10 w-auto object-contain"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-navy-800 truncate">
                AFCALINK Admin
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                Gestion des préinscriptions étudiants
              </p>
            </div>
          </div>
          <nav className="flex items-center gap-2 text-xs font-semibold">
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 ${
                pathname === "/admin"
                  ? "bg-navy-800 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Tableau de bord
            </Link>
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100"
            >
              Site public
            </Link>
            <Link
              href="/admin/login"
              className="sm:hidden inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100"
            >
              <LogIn className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
