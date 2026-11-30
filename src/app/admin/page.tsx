import { Users, MapPin, TrendingUp, CheckCircle2 } from "lucide-react";

export default function AdminDashboardPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-800">
            Espace d&apos;administration
          </h1>
          <p className="text-sm text-slate-600">
            Tableau de bord AFCALINK Travel – Connectez Supabase Auth pour
            activer les données en direct.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold">
          Accès réservé aux administrateurs
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {[
          { label: "Total inscriptions", value: "—", icon: Users },
          { label: "Campagne active", value: "NORD-2026-01", icon: MapPin },
          { label: "Dossiers en cours", value: "—", icon: TrendingUp },
          { label: "Prospects convertis", value: "—", icon: CheckCircle2 },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm"
            >
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
                <span>{kpi.label}</span>
                <Icon className="h-4 w-4 text-gold-500" />
              </div>
              <div className="text-2xl font-extrabold text-navy-800">
                {kpi.value}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
        <h2 className="font-bold text-navy-800 mb-2">
          Prochaines étapes pour activer l&apos;administration
        </h2>
        <ol className="list-decimal list-inside text-sm text-slate-600 space-y-1.5">
          <li>
            Créez un projet Supabase et exécutez{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">
              supabase/migrations/001_initial_schema.sql
            </code>
            .
          </li>
          <li>
            Copiez <code className="bg-slate-100 px-1.5 py-0.5 rounded">.env.example</code>{" "}
            vers <code className="bg-slate-100 px-1.5 py-0.5 rounded">.env.local</code>{" "}
            et renseignez vos clés Supabase.
          </li>
          <li>
            Ajoutez votre premier administrateur dans{" "}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">public.admin_users</code>.
          </li>
        </ol>
      </div>
    </div>
  );
}
