"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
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
    </>
  );
}
