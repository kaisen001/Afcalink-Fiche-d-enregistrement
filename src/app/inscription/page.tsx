import { Suspense } from "react";
import RegistrationWizard from "@/components/RegistrationWizard";

export default function InscriptionPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-navy-800">
          Formulaire de préinscription
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Remplissez les 6 étapes ci-dessous. Vos réponses sont sauvegardées
          localement au fur et à mesure.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl bg-white p-8 text-center text-slate-500 border border-slate-200">
            Chargement du formulaire...
          </div>
        }
      >
        <RegistrationWizard />
      </Suspense>
    </div>
  );
}
