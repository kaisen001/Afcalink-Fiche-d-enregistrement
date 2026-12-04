"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  MapPin,
  TrendingUp,
  CheckCircle2,
  LogOut,
  RefreshCw,
  Search,
  Download,
  X,
  Phone,
  Mail,
  MessageCircle,
  Filter,
  AlertTriangle,
  Globe2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type FollowUpStatus =
  | "nouveau"
  | "a_contacter"
  | "contacte"
  | "interesse"
  | "dossier_en_cours"
  | "converti"
  | "non_interesse";

type RegistrationRow = {
  id: string;
  reference_code: string;
  created_at: string;
  source: string | null;
  potential_duplicate: boolean;
  campaigns: { name: string; code: string } | null;
  students: {
    first_name: string;
    last_name: string;
    phone: string;
    whatsapp: string;
    email: string | null;
    region: string;
    city: string;
    department: string | null;
    current_institution: string | null;
    last_diploma: string | null;
    academic_field: string | null;
    destination: string;
    target_degree: string;
    desired_field: string;
    target_departure: string;
    funding_mode: string | null;
  } | null;
  follow_ups: {
    id?: string;
    status: FollowUpStatus | string;
  } | null;
};

const STATUS_LABELS: Record<string, string> = {
  nouveau: "Nouveau",
  a_contacter: "À contacter",
  contacte: "Contacté",
  interesse: "Intéressé",
  dossier_en_cours: "Dossier en cours",
  converti: "Converti",
  non_interesse: "Non intéressé",
};

const STATUS_STYLES: Record<string, string> = {
  nouveau: "bg-sky-50 text-sky-800 ring-sky-200",
  a_contacter: "bg-amber-50 text-amber-800 ring-amber-200",
  contacte: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  interesse: "bg-violet-50 text-violet-800 ring-violet-200",
  dossier_en_cours: "bg-orange-50 text-orange-800 ring-orange-200",
  converti: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  non_interesse: "bg-slate-100 text-slate-600 ring-slate-200",
};

const DESTINATION_LABELS: Record<string, string> = {
  chine: "Chine",
  canada: "Canada",
  france: "France",
};

const DEGREE_LABELS: Record<string, string> = {
  formation_professionnelle: "Formation pro.",
  licence: "Licence",
  master: "Master",
  doctorat: "Doctorat",
  autre: "Autre",
};

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [adminName, setAdminName] = useState("Administrateur");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [destinationFilter, setDestinationFilter] = useState("all");
  const [selected, setSelected] = useState<RegistrationRow | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadData = async (soft = false) => {
    setError(null);
    if (soft) setRefreshing(true);
    else setLoading(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/admin/login");
        return;
      }

      const { data: admin } = await supabase
        .from("admin_users")
        .select("full_name, is_active")
        .eq("id", user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (!admin) {
        await supabase.auth.signOut();
        router.replace("/admin/login");
        return;
      }

      setAdminName(admin.full_name || "Administrateur");

      const { data, error: fetchError } = await supabase
        .from("registrations")
        .select(
          `
          id,
          reference_code,
          created_at,
          source,
          potential_duplicate,
          campaigns!campaign_id ( name, code ),
          students!student_id (
            first_name,
            last_name,
            phone,
            whatsapp,
            email,
            region,
            city,
            department,
            current_institution,
            last_diploma,
            academic_field,
            destination,
            target_degree,
            desired_field,
            target_departure,
            funding_mode
          ),
          follow_ups!registration_id ( id, status )
        `
        )
        .order("created_at", { ascending: false })
        .limit(300);

      if (fetchError) {
        setError(fetchError.message);
        setRows([]);
      } else {
        const normalized = (
          (data as unknown as Array<Record<string, unknown>>) || []
        ).map((row) => {
          const students = Array.isArray(row.students)
            ? row.students[0] ?? null
            : row.students;
          const campaigns = Array.isArray(row.campaigns)
            ? row.campaigns[0] ?? null
            : row.campaigns;
          const followUps = Array.isArray(row.follow_ups)
            ? row.follow_ups[0] ?? null
            : row.follow_ups;
          return {
            ...row,
            students,
            campaigns,
            follow_ups: followUps,
          } as RegistrationRow;
        });
        setRows(normalized);
        if (selected) {
          const refreshed = normalized.find((r) => r.id === selected.id) || null;
          setSelected(refreshed);
        }
      }
    } catch {
      setError("Erreur de chargement du tableau de bord.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const status = row.follow_ups?.status || "nouveau";
      const destination = row.students?.destination || "";
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (destinationFilter !== "all" && destination !== destinationFilter)
        return false;
      if (!q) return true;
      const haystack = [
        row.reference_code,
        row.students?.first_name,
        row.students?.last_name,
        row.students?.phone,
        row.students?.whatsapp,
        row.students?.email,
        row.students?.city,
        row.students?.region,
        row.students?.desired_field,
        row.campaigns?.code,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, query, statusFilter, destinationFilter]);

  const stats = useMemo(() => {
    const total = rows.length;
    const nouveaux = rows.filter(
      (r) => (r.follow_ups?.status || "nouveau") === "nouveau"
    ).length;
    const enCours = rows.filter(
      (r) => r.follow_ups?.status === "dossier_en_cours"
    ).length;
    const convertis = rows.filter(
      (r) => r.follow_ups?.status === "converti"
    ).length;
    const byDestination = {
      chine: rows.filter((r) => r.students?.destination === "chine").length,
      canada: rows.filter((r) => r.students?.destination === "canada").length,
      france: rows.filter((r) => r.students?.destination === "france").length,
    };
    return { total, nouveaux, enCours, convertis, byDestination };
  }, [rows]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/admin/login");
  };

  const handleStatusChange = async (
    row: RegistrationRow,
    nextStatus: string
  ) => {
    if (!row.follow_ups?.id && !row.id) return;
    setUpdatingStatus(true);
    try {
      const supabase = createClient();
      if (row.follow_ups?.id) {
        const { error: updateError } = await supabase
          .from("follow_ups")
          .update({ status: nextStatus, updated_at: new Date().toISOString() })
          .eq("id", row.follow_ups.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from("follow_ups").insert({
          registration_id: row.id,
          status: nextStatus,
        });
        if (insertError) throw insertError;
      }
      await loadData(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de mettre à jour le statut."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      "Reference",
      "Nom",
      "Prenom",
      "Telephone",
      "WhatsApp",
      "Email",
      "Region",
      "Ville",
      "Destination",
      "Niveau",
      "Domaine",
      "Depart",
      "Statut",
      "Campagne",
      "Date",
    ];
    const lines = filteredRows.map((row) =>
      [
        row.reference_code,
        row.students?.last_name || "",
        row.students?.first_name || "",
        row.students?.phone || "",
        row.students?.whatsapp || "",
        row.students?.email || "",
        row.students?.region || "",
        row.students?.city || "",
        DESTINATION_LABELS[row.students?.destination || ""] ||
          row.students?.destination ||
          "",
        DEGREE_LABELS[row.students?.target_degree || ""] ||
          row.students?.target_degree ||
          "",
        row.students?.desired_field || "",
        row.students?.target_departure || "",
        STATUS_LABELS[row.follow_ups?.status || "nouveau"] || "",
        row.campaigns?.code || "",
        new Date(row.created_at).toLocaleString("fr-FR"),
      ]
        .map((v) => csvEscape(String(v)))
        .join(",")
    );
    const blob = new Blob([[headers.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `afcalink-inscriptions-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center text-slate-500 shadow-sm">
        Chargement du tableau de bord...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-600 mb-1">
            Console AFCALINK
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-800">
            Tableau de bord
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Connecté en tant que <strong>{adminName}</strong> · Suivi des
            préinscriptions Chine, Canada et France
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Actualiser
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3 py-2 text-xs font-semibold text-white hover:bg-navy-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Déconnexion
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total inscriptions",
            value: String(stats.total),
            hint: `${stats.nouveaux} nouveau(x)`,
            icon: Users,
            tone: "from-navy-800 to-navy-700",
          },
          {
            label: "Campagne active",
            value: "NORD-2026-01",
            hint: "Région du Nord",
            icon: MapPin,
            tone: "from-[#0b4a99] to-[#145bb3]",
          },
          {
            label: "Dossiers en cours",
            value: String(stats.enCours),
            hint: "Accompagnement démarré",
            icon: TrendingUp,
            tone: "from-amber-500 to-orange-500",
          },
          {
            label: "Prospects convertis",
            value: String(stats.convertis),
            hint: "Clients engagés",
            icon: CheckCircle2,
            tone: "from-emerald-600 to-teal-600",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    {kpi.label}
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-navy-800 tracking-tight">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{kpi.hint}</p>
                </div>
                <div
                  className={`h-10 w-10 rounded-xl bg-gradient-to-br ${kpi.tone} text-white flex items-center justify-center shadow-sm`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Destination breakdown */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { key: "chine", label: "Chine", count: stats.byDestination.chine },
          { key: "canada", label: "Canada", count: stats.byDestination.canada },
          { key: "france", label: "France", count: stats.byDestination.france },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() =>
              setDestinationFilter((prev) =>
                prev === item.key ? "all" : item.key
              )
            }
            className={`rounded-xl border px-4 py-3 text-left transition-colors ${
              destinationFilter === item.key
                ? "border-navy-800 bg-navy-800 text-white"
                : "border-slate-200 bg-white hover:border-navy-700/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold">
                <Globe2 className="h-4 w-4" />
                {item.label}
              </span>
              <span className="text-lg font-extrabold">{item.count}</span>
            </div>
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters + table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center gap-3 lg:justify-between">
          <div>
            <h2 className="font-bold text-navy-800">Inscriptions</h2>
            <p className="text-xs text-slate-500">
              {filteredRows.length} résultat(s) · chaque fiche est aussi envoyée
              sur WhatsApp
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <div className="relative min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher nom, téléphone, référence..."
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm outline-none focus:border-navy-800 focus:ring-2 focus:ring-navy-800/10"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 pl-8 pr-8 py-2 text-sm outline-none focus:border-navy-800 bg-white"
              >
                <option value="all">Tous les statuts</option>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Aucune inscription ne correspond à vos filtres.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Référence</th>
                  <th className="px-4 py-3 font-semibold">Candidat</th>
                  <th className="px-4 py-3 font-semibold">Contact</th>
                  <th className="px-4 py-3 font-semibold">Destination</th>
                  <th className="px-4 py-3 font-semibold">Statut</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const status = row.follow_ups?.status || "nouveau";
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelected(row)}
                      className="border-t border-slate-100 hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-bold text-navy-800">
                          {row.reference_code}
                        </div>
                        {row.potential_duplicate && (
                          <span className="mt-1 inline-flex rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-[10px] font-semibold">
                            Doublon probable
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">
                          {row.students?.first_name} {row.students?.last_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {row.students?.city}
                          {row.students?.region
                            ? `, ${row.students.region}`
                            : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{row.students?.phone}</div>
                        <div className="text-slate-400">
                          WA {row.students?.whatsapp}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-navy-800">
                          {DESTINATION_LABELS[
                            row.students?.destination || ""
                          ] || row.students?.destination}
                        </div>
                        <div className="text-xs text-slate-500">
                          {DEGREE_LABELS[row.students?.target_degree || ""] ||
                            row.students?.target_degree}{" "}
                          · {row.students?.desired_field}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${
                            STATUS_STYLES[status] || STATUS_STYLES.nouveau
                          }`}
                        >
                          {STATUS_LABELS[status] || status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(row.created_at).toLocaleString("fr-FR", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Fermer"
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setSelected(null)}
          />
          <aside className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Fiche étudiant
                </p>
                <h3 className="text-lg font-extrabold text-navy-800">
                  {selected.students?.first_name} {selected.students?.last_name}
                </h3>
                <p className="font-mono text-xs font-semibold text-gold-600 mt-0.5">
                  {selected.reference_code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <section className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Contact
                </h4>
                <div className="rounded-xl border border-slate-200 p-3 space-y-2 text-sm">
                  <a
                    href={`tel:${selected.students?.phone}`}
                    className="flex items-center gap-2 text-slate-700 hover:text-navy-800"
                  >
                    <Phone className="h-4 w-4 text-navy-800" />
                    {selected.students?.phone}
                  </a>
                  <a
                    href={`https://wa.me/${(selected.students?.whatsapp || "").replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-slate-700 hover:text-navy-800"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                    WhatsApp {selected.students?.whatsapp}
                  </a>
                  {selected.students?.email && (
                    <a
                      href={`mailto:${selected.students.email}`}
                      className="flex items-center gap-2 text-slate-700 hover:text-navy-800"
                    >
                      <Mail className="h-4 w-4 text-navy-800" />
                      {selected.students.email}
                    </a>
                  )}
                </div>
              </section>

              <section className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Projet d&apos;études
                </h4>
                <div className="rounded-xl border border-slate-200 p-3 text-sm space-y-1.5">
                  <p>
                    <span className="text-slate-500">Destination :</span>{" "}
                    <strong>
                      {DESTINATION_LABELS[
                        selected.students?.destination || ""
                      ] || selected.students?.destination}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Niveau :</span>{" "}
                    {DEGREE_LABELS[selected.students?.target_degree || ""] ||
                      selected.students?.target_degree}
                  </p>
                  <p>
                    <span className="text-slate-500">Domaine :</span>{" "}
                    {selected.students?.desired_field}
                  </p>
                  <p>
                    <span className="text-slate-500">Départ :</span>{" "}
                    {selected.students?.target_departure}
                  </p>
                  <p>
                    <span className="text-slate-500">Financement :</span>{" "}
                    {{
                      bourse_partielle: "Bourse partielle",
                      bourse_complete: "Bourse complète",
                      bourse_totale: "Bourse totale",
                      autofinancement: "Autofinancement",
                    }[selected.students?.funding_mode || ""] ||
                      selected.students?.funding_mode?.replace(/_/g, " ")}
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Localisation &amp; parcours
                </h4>
                <div className="rounded-xl border border-slate-200 p-3 text-sm space-y-1.5">
                  <p>
                    {selected.students?.city}
                    {selected.students?.department
                      ? `, ${selected.students.department}`
                      : ""}
                    , {selected.students?.region}
                  </p>
                  <p>
                    <span className="text-slate-500">Université :</span>{" "}
                    {selected.students?.current_institution || "—"}
                  </p>
                  <p>
                    <span className="text-slate-500">Diplôme :</span>{" "}
                    {selected.students?.last_diploma || "—"}
                    {selected.students?.academic_field
                      ? ` (${selected.students.academic_field})`
                      : ""}
                  </p>
                  <p>
                    <span className="text-slate-500">Campagne :</span>{" "}
                    {selected.campaigns?.code || "—"}
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Statut de suivi
                </h4>
                <select
                  disabled={updatingStatus}
                  value={selected.follow_ups?.status || "nouveau"}
                  onChange={(e) => handleStatusChange(selected, e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-navy-800 bg-white disabled:opacity-50"
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </section>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
