"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword(
        {
          email: email.trim(),
          password,
        }
      );

      if (signInError || !data.user) {
        setError("Identifiants incorrects. Vérifiez votre e-mail et mot de passe.");
        return;
      }

      const { data: admin } = await supabase
        .from("admin_users")
        .select("id, is_active")
        .eq("id", data.user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (!admin) {
        await supabase.auth.signOut();
        setError("Ce compte n'a pas les droits d'administration.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Impossible de se connecter pour le moment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="rounded-2xl bg-white shadow-xl border border-white/40 p-8">
        <div className="mb-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-600 mb-2">
            Accès sécurisé
          </p>
          <h1 className="text-2xl font-extrabold text-navy-800">
            Connexion administrateur
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Réservé au personnel autorisé AFCALINK Travel.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">E-mail</span>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-navy-800 focus:ring-2 focus:ring-navy-800/15"
                placeholder="admin@afcalink.travel"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">
              Mot de passe
            </span>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-navy-800 focus:ring-2 focus:ring-navy-800/15"
                placeholder="••••••••"
              />
            </div>
          </label>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-navy-800 px-4 py-3 text-sm font-bold text-white hover:bg-navy-700 disabled:opacity-50 transition-colors"
          >
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>
      </div>
    </div>
  );
}
