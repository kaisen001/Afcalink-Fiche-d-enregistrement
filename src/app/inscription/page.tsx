"use client";

import { Suspense } from "react";
import RegistrationWizard from "@/components/RegistrationWizard";
import { useLanguage } from "@/lib/i18n";

export default function InscriptionPage() {
  const { t } = useLanguage();

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-navy-800">
          {t("formTitle")}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{t("formSubtitle")}</p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl bg-white p-8 text-center text-slate-500 border border-slate-200">
            {t("formLoading")}
          </div>
        }
      >
        <RegistrationWizard />
      </Suspense>
    </div>
  );
}
