"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  RefreshCw,
  Wifi,
} from "lucide-react";
import type { RegistrationFormData } from "@/types/database";
import {
  clearLocalDraft,
  enqueueRegistration,
  getOfflineQueue,
  loadLocalDraft,
  saveLocalDraft,
  syncOfflineQueue,
} from "@/lib/offline-queue";

const CAMEROON_REGIONS = [
  "Adamaoua",
  "Centre",
  "Est",
  "Extrême-Nord",
  "Littoral",
  "Nord",
  "Nord-Ouest",
  "Ouest",
  "Sud",
  "Sud-Ouest",
];

const NORTH_DEPARTMENTS: Record<string, string[]> = {
  Bénoué: [
    "Garoua I",
    "Garoua II",
    "Garoua III",
    "Baschéo",
    "Bibemi",
    "Demsa (Gashiga)",
    "Lagdo",
    "Mayo-Hourna",
    "Ngong",
    "Pitoa",
    "Tcheboa",
    "Touroua",
  ],
  Faro: ["Poli", "Beka"],
  "Mayo-Louti": ["Guider", "Figuil", "Mayo-Oulo"],
  "Mayo-Rey": ["Tcholliré", "Madingring", "Rey-Bouba", "Touboro"],
};

const CAMEROON_UNIVERSITIES = [
  "Université de Garoua",
  "Université de Ngaoundéré",
  "Université de Maroua",
  "Université de Yaoundé I",
  "Université de Yaoundé II",
  "Université de Douala",
  "Université de Dschang",
  "Université de Buea",
  "Université de Bamenda",
  "Université de Bertoua",
  "Université d'Ebolowa",
  "Institut Universitaire de Technologie (IUT)",
  "Institut Supérieur Privé",
  "Autre",
];

const STEPS = [
  "Informations personnelles",
  "Localisation",
  "Parcours académique",
  "Projet d'études",
  "Informations complémentaires",
  "Vérification et consentement",
];

const INITIAL_DATA: RegistrationFormData = {
  campaignCode: "NORD-2026-01",
  registeredBy: "",
  lastName: "",
  firstName: "",
  gender: "M",
  birthDate: "",
  nationality: "Camerounaise",
  phone: "",
  whatsappSameAsPhone: true,
  whatsapp: "",
  email: "",
  region: "Nord",
  department: "Bénoué",
  city: "Garoua I",
  neighborhood: "",
  currentInstitution: "Université de Garoua",
  lastDiploma: "",
  bacSeries: "",
  academicField: "",
  diplomaInstitution: "",
  graduationYear: "",
  gradeOrMention: "",
  destination: "chine",
  targetDegree: "licence",
  desiredField: "",
  targetDeparture: "Mars 2027",
  fundingMode: "bourse_complete",
  passport: "non",
  englishLevel: "debutant",
  frenchLevel: "courant",
  priorApplication: false,
  priorScholarship: false,
  priorScholarshipDetails: "",
  consentGiven: false,
};

export default function RegistrationWizard() {
  const searchParams = useSearchParams();
  const urlCampaign = searchParams.get("campaign");

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<RegistrationFormData>(INITIAL_DATA);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    mode: "sent" | "queued";
    referenceCode?: string;
    whatsappUrl?: string;
  } | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  // Load saved draft + campaign param on mount
  useEffect(() => {
    const draft = loadLocalDraft();
    setForm((prev) => ({
      ...prev,
      ...(draft ?? {}),
      campaignCode: urlCampaign || draft?.campaignCode || prev.campaignCode,
    }));
    setPendingCount(getOfflineQueue().length);
  }, [urlCampaign]);

  // Auto-save local draft
  useEffect(() => {
    if (!result) {
      saveLocalDraft(form);
    }
  }, [form, result]);

  const update = <K extends keyof RegistrationFormData>(
    key: K,
    value: RegistrationFormData[K]
  ) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "phone" && prev.whatsappSameAsPhone) {
        next.whatsapp = String(value);
      }
      if (key === "whatsappSameAsPhone" && value === true) {
        next.whatsapp = prev.phone;
      }
      if (key === "region") {
        if (value === "Nord") {
          const defaultDept = "Bénoué";
          next.department = defaultDept;
          next.city = NORTH_DEPARTMENTS[defaultDept][0];
        } else {
          next.department = "";
          next.city = "";
        }
      }
      if (key === "department" && prev.region === "Nord") {
        const arrondissements = NORTH_DEPARTMENTS[String(value)] ?? [];
        next.city = arrondissements[0] ?? "";
      }
      return next;
    });
  };

  const handleSyncQueue = async () => {
    setSyncing(true);
    await syncOfflineQueue();
    setPendingCount(getOfflineQueue().length);
    setSyncing(false);
  };

  const validateStep = (currentStep: number): string | null => {
    if (currentStep === 0) {
      if (!form.lastName.trim()) return "Veuillez renseigner votre nom.";
      if (!form.firstName.trim()) return "Veuillez renseigner votre prénom.";
      if (!form.birthDate) return "Veuillez renseigner votre date de naissance.";
      if (!form.nationality.trim()) return "Veuillez renseigner votre nationalité.";
      const cleanPhone = form.phone.replace(/\s+/g, "");
      if (cleanPhone.length < 8)
        return "Veuillez renseigner un numéro de téléphone valide (au moins 8 chiffres).";
      const cleanWhatsapp = (
        form.whatsappSameAsPhone ? form.phone : form.whatsapp
      ).replace(/\s+/g, "");
      if (cleanWhatsapp.length < 8)
        return "Veuillez renseigner un numéro WhatsApp valide (au moins 8 chiffres).";
      if (
        form.email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
      ) {
        return "Veuillez saisir une adresse e-mail valide.";
      }
    }

    if (currentStep === 1) {
      if (!form.region.trim()) return "Veuillez sélectionner votre région.";
      if (!form.department.trim())
        return "Veuillez renseigner votre département.";
      if (!form.city.trim())
        return "Veuillez renseigner votre ville / arrondissement.";
      if (!form.neighborhood.trim())
        return "Veuillez renseigner votre quartier.";
      if (!form.currentInstitution.trim())
        return "Veuillez sélectionner votre université actuelle.";
    }

    if (currentStep === 2) {
      if (!form.lastDiploma.trim())
        return "Veuillez renseigner votre dernier diplôme ou niveau actuel.";
      if (!form.academicField.trim())
        return "Veuillez renseigner votre filière ou spécialité.";
    }

    if (currentStep === 3) {
      if (!form.destination)
        return "Veuillez sélectionner une destination souhaitée.";
      if (!form.targetDegree)
        return "Veuillez sélectionner le niveau recherché.";
      if (!form.desiredField.trim())
        return "Veuillez renseigner le domaine d'études souhaité.";
      if (!form.targetDeparture)
        return "Veuillez sélectionner la période de départ envisagée.";
      if (!form.fundingMode)
        return "Veuillez sélectionner le mode de financement envisagé.";
    }

    if (currentStep === 4) {
      if (!form.englishLevel)
        return "Veuillez sélectionner votre niveau d'anglais.";
      if (!form.frenchLevel)
        return "Veuillez sélectionner votre niveau de français.";
      if (form.priorScholarship && !form.priorScholarshipDetails.trim()) {
        return "Veuillez préciser la bourse déjà obtenue.";
      }
    }

    return null;
  };

  const handleNext = () => {
    const validationError = validateStep(step);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSubmit = async () => {
    setError(null);
    if (!form.consentGiven) {
      setError("Veuillez accepter le traitement de vos données pour continuer.");
      return;
    }

    setSubmitting(true);
    const clientSubmissionId = crypto.randomUUID();
    const payload = {
      ...form,
      whatsapp: form.whatsappSameAsPhone ? form.phone : form.whatsapp,
      clientSubmissionId,
      source: urlCampaign ? "campaign_link" : "direct",
    };

    try {
      if (!navigator.onLine) {
        enqueueRegistration(payload, clientSubmissionId);
        clearLocalDraft();
        setPendingCount(getOfflineQueue().length);
        setResult({ mode: "queued" });
        return;
      }

      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Erreur lors de l'envoi du formulaire.");
        return;
      }

      clearLocalDraft();
      const agencyPhone = (
        process.env.NEXT_PUBLIC_AGENCY_WHATSAPP || ""
      ).replace(/\D/g, "");

      // Dual destination:
      // 1) Admin dashboard (already saved in Supabase above)
      // 2) WhatsApp — use location.assign (not window.open) so browsers do not block it
      if (agencyPhone) {
        const lines = [
          `*NOUVELLE PRÉINSCRIPTION AFCALINK TRAVEL*`,
          `Référence : *${data.referenceCode}*`,
          `Campagne : ${form.campaignCode || "Direct"}`,
          ``,
          `*Candidat :* ${form.firstName} ${form.lastName} (${form.gender})`,
          `*Téléphone :* ${form.phone}`,
          `*WhatsApp :* ${payload.whatsapp}`,
          form.email ? `*E-mail :* ${form.email}` : null,
          `*Localisation :* ${form.city}${form.department ? `, ${form.department}` : ""}, ${form.region}`,
          form.currentInstitution
            ? `*Université :* ${form.currentInstitution}`
            : null,
          `*Diplôme / Niveau :* ${form.lastDiploma}${form.academicField ? ` (${form.academicField})` : ""}`,
          ``,
          `*Destination :* ${form.destination.toUpperCase()}`,
          `*Niveau recherché :* ${form.targetDegree}`,
          `*Domaine :* ${form.desiredField}`,
          `*Départ envisagé :* ${form.targetDeparture}`,
          `*Financement :* ${form.fundingMode}`,
        ].filter(Boolean);

        const whatsappUrl = `https://wa.me/${agencyPhone}?text=${encodeURIComponent(
          lines.join("\n")
        )}`;

        setResult({
          mode: "sent",
          referenceCode: data.referenceCode,
          whatsappUrl,
        });

        // Small delay so the success screen can paint, then open WhatsApp
        window.setTimeout(() => {
          window.location.assign(whatsappUrl);
        }, 900);
        return;
      }

      setResult({
        mode: "sent",
        referenceCode: data.referenceCode,
      });
    } catch {
      enqueueRegistration(payload, clientSubmissionId);
      clearLocalDraft();
      setPendingCount(getOfflineQueue().length);
      setResult({ mode: "queued" });
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="rounded-2xl bg-white p-8 border border-slate-200 shadow-sm text-center">
        {result.mode === "sent" ? (
          <>
            <CheckCircle2 className="h-14 w-14 text-emerald-600 mx-auto mb-4" />
            <h2 className="text-2xl font-extrabold text-navy-800 mb-2">
              Préinscription enregistrée !
            </h2>
            <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
              Merci pour votre inscription. Votre fiche a été enregistrée dans
              le tableau de bord AFCALINK et va s&apos;ouvrir sur{" "}
              <strong>WhatsApp</strong> pour le suivi avec notre équipe.
            </p>
          </>
        ) : (
          <>
            <CloudOff className="h-14 w-14 text-amber-500 mx-auto mb-4" />
            <h2 className="text-2xl font-extrabold text-navy-800 mb-2">
              Enregistré en attente d&apos;envoi
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              Votre connexion est indisponible. La fiche est sauvegardée sur cet
              appareil et sera synchronisée dès le retour du réseau. Votre
              numéro d&apos;enregistrement sera attribué après confirmation du
              serveur.
            </p>
          </>
        )}

        <div>
          <button
            type="button"
            onClick={() => {
              setForm({
                ...INITIAL_DATA,
                campaignCode: urlCampaign || INITIAL_DATA.campaignCode,
              });
              setStep(0);
              setResult(null);
            }}
            className="rounded-xl bg-gold-500 px-5 py-2.5 text-sm font-bold text-navy-900 hover:bg-gold-600 transition-colors"
          >
            Nouvelle préinscription
          </button>
        </div>
      </div>
    );
  }

  const progress = Math.round(((step + 1) / STEPS.length) * 100);
  const isNorthRegion = form.region === "Nord";
  const northArrondissements =
    NORTH_DEPARTMENTS[form.department] ?? NORTH_DEPARTMENTS["Bénoué"];

  return (
    <div className="space-y-4">
      {/* Offline queue banner */}
      {pendingCount > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-amber-900">
            <Wifi className="h-4 w-4 shrink-0" />
            <span>
              <strong>{pendingCount}</strong> fiche(s) en attente de
              synchronisation
            </span>
          </div>
          <button
            type="button"
            onClick={handleSyncQueue}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            Synchroniser
          </button>
        </div>
      )}

      {/* Progress */}
      <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
          <span>
            Étape {step + 1} sur {STEPS.length} —{" "}
            <span className="text-navy-800">{STEPS[step]}</span>
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-gold-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        {form.campaignCode && (
          <p className="text-xs text-slate-500 mt-2">
            Campagne associée :{" "}
            <span className="font-semibold text-navy-800">
              {form.campaignCode}
            </span>
          </p>
        )}
      </div>

      {/* Form Card */}
      <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-4">
        {step === 0 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom *">
                <input
                  required
                  value={form.lastName}
                  onChange={(e) => update("lastName", e.target.value)}
                  className="input"
                  placeholder="Ex. OUMAROU"
                />
              </Field>
              <Field label="Prénom(s) *">
                <input
                  required
                  value={form.firstName}
                  onChange={(e) => update("firstName", e.target.value)}
                  className="input"
                  placeholder="Ex. Aminata"
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Sexe *">
                <select
                  value={form.gender}
                  onChange={(e) =>
                    update("gender", e.target.value as "M" | "F")
                  }
                  className="input"
                >
                  <option value="M">Masculin</option>
                  <option value="F">Féminin</option>
                </select>
              </Field>
              <Field label="Date de naissance *">
                <input
                  type="date"
                  required
                  value={form.birthDate}
                  onChange={(e) => update("birthDate", e.target.value)}
                  className="input"
                />
              </Field>
              <Field label="Nationalité *">
                <input
                  required
                  value={form.nationality}
                  onChange={(e) => update("nationality", e.target.value)}
                  className="input"
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Téléphone *">
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  className="input"
                  placeholder="+237 6XX XXX XXX"
                />
              </Field>
              <Field label="WhatsApp *">
                <input
                  type="tel"
                  required
                  disabled={form.whatsappSameAsPhone}
                  value={form.whatsappSameAsPhone ? form.phone : form.whatsapp}
                  onChange={(e) => update("whatsapp", e.target.value)}
                  className="input disabled:bg-slate-100"
                  placeholder="+237 6XX XXX XXX"
                />
                <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={form.whatsappSameAsPhone}
                    onChange={(e) =>
                      update("whatsappSameAsPhone", e.target.checked)
                    }
                  />
                  Identique au numéro de téléphone
                </label>
              </Field>
            </div>
            <Field label="Adresse e-mail (facultative)">
              <input
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                className="input"
                placeholder="etudiant@exemple.com"
              />
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Région *">
                <select
                  value={form.region}
                  onChange={(e) => update("region", e.target.value)}
                  className="input"
                >
                  {CAMEROON_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Département">
                {isNorthRegion ? (
                  <select
                    value={form.department}
                    onChange={(e) => update("department", e.target.value)}
                    className="input"
                  >
                    {Object.keys(NORTH_DEPARTMENTS).map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={form.department}
                    onChange={(e) => update("department", e.target.value)}
                    className="input"
                    placeholder="Département"
                  />
                )}
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Ville / Arrondissement *">
                {isNorthRegion ? (
                  <select
                    value={form.city}
                    onChange={(e) => update("city", e.target.value)}
                    className="input"
                  >
                    {northArrondissements.map((arr) => (
                      <option key={arr} value={arr}>
                        {arr}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    value={form.city}
                    onChange={(e) => update("city", e.target.value)}
                    className="input"
                    placeholder="Ville / Arrondissement"
                  />
                )}
              </Field>
              <Field label="Quartier">
                <input
                  value={form.neighborhood}
                  onChange={(e) => update("neighborhood", e.target.value)}
                  className="input"
                />
              </Field>
            </div>

            <Field label="Université actuelle">
              <select
                value={form.currentInstitution}
                onChange={(e) => update("currentInstitution", e.target.value)}
                className="input"
              >
                <option value="">-- Sélectionner une université --</option>
                {CAMEROON_UNIVERSITIES.map((uni) => (
                  <option key={uni} value={uni}>
                    {uni}
                  </option>
                ))}
              </select>
            </Field>
          </>
        )}

        {step === 2 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Dernier diplôme obtenu ou niveau actuel *">
                <input
                  required
                  value={form.lastDiploma}
                  onChange={(e) => update("lastDiploma", e.target.value)}
                  className="input"
                  placeholder="Ex. Baccalauréat, Licence 3..."
                />
              </Field>
              <Field label="Filière ou spécialité">
                <input
                  value={form.academicField}
                  onChange={(e) => update("academicField", e.target.value)}
                  className="input"
                  placeholder="Ex. Informatique, Droit, Sciences..."
                />
              </Field>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Destination souhaitée *">
                <select
                  value={form.destination}
                  onChange={(e) =>
                    update(
                      "destination",
                      e.target.value as RegistrationFormData["destination"]
                    )
                  }
                  className="input"
                >
                  <option value="chine">Chine</option>
                  <option value="canada">Canada</option>
                  <option value="france">France</option>
                </select>
              </Field>
              <Field label="Niveau recherché *">
                <select
                  value={form.targetDegree}
                  onChange={(e) =>
                    update(
                      "targetDegree",
                      e.target.value as RegistrationFormData["targetDegree"]
                    )
                  }
                  className="input"
                >
                  <option value="formation_professionnelle">
                    Formation professionnelle
                  </option>
                  <option value="licence">Licence</option>
                  <option value="master">Master</option>
                  <option value="doctorat">Doctorat</option>
                  <option value="autre">Autre</option>
                </select>
              </Field>
            </div>
            <Field label="Domaine d'études souhaité *">
              <input
                required
                value={form.desiredField}
                onChange={(e) => update("desiredField", e.target.value)}
                className="input"
                placeholder="Ex. Informatique, Médecine, Génie Civil..."
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Période de départ envisagée *">
                <select
                  value={form.targetDeparture}
                  onChange={(e) => update("targetDeparture", e.target.value)}
                  className="input"
                >
                  <option value="Mars 2027">Mars 2027</option>
                  <option value="Septembre 2027">Septembre 2027</option>
                </select>
              </Field>
              <Field label="Mode de financement envisagé *">
                <select
                  value={form.fundingMode}
                  onChange={(e) =>
                    update(
                      "fundingMode",
                      e.target.value as RegistrationFormData["fundingMode"]
                    )
                  }
                  className="input"
                >
                  <option value="bourse_complete">Bourse complète</option>
                  <option value="bourse_partielle">Bourse partielle</option>
                  <option value="autofinancement">Autofinancement</option>
                </select>
              </Field>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Niveau d'anglais *">
                <select
                  value={form.englishLevel}
                  onChange={(e) =>
                    update(
                      "englishLevel",
                      e.target.value as RegistrationFormData["englishLevel"]
                    )
                  }
                  className="input"
                >
                  <option value="debutant">Débutant</option>
                  <option value="intermediaire">Intermédiaire</option>
                  <option value="avance">Avancé</option>
                  <option value="courant">Courant</option>
                </select>
              </Field>
              <Field label="Niveau de français *">
                <select
                  value={form.frenchLevel}
                  onChange={(e) =>
                    update(
                      "frenchLevel",
                      e.target.value as RegistrationFormData["frenchLevel"]
                    )
                  }
                  className="input"
                >
                  <option value="debutant">Débutant</option>
                  <option value="intermediaire">Intermédiaire</option>
                  <option value="avance">Avancé</option>
                  <option value="courant">Courant</option>
                </select>
              </Field>
            </div>

            <div className="space-y-2 pt-2">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.priorScholarship}
                  onChange={(e) => update("priorScholarship", e.target.checked)}
                />
                J&apos;ai déjà obtenu une bourse par le passé
              </label>
            </div>

            {form.priorScholarship && (
              <Field label="Précisions sur la bourse obtenue">
                <input
                  value={form.priorScholarshipDetails}
                  onChange={(e) =>
                    update("priorScholarshipDetails", e.target.value)
                  }
                  className="input"
                />
              </Field>
            )}
          </>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm space-y-1.5 border border-slate-200">
              <p>
                <strong>Candidat :</strong> {form.firstName} {form.lastName} (
                {form.gender})
              </p>
              <p>
                <strong>Contact :</strong> {form.phone}
                {form.email ? ` • ${form.email}` : ""}
              </p>
              <p>
                <strong>Localisation :</strong> {form.city}, {form.department ? `${form.department}, ` : ""}{form.region}
              </p>
              <p>
                <strong>Diplôme :</strong> {form.lastDiploma}
              </p>
              <p>
                <strong>Projet :</strong> {form.destination.toUpperCase()} —{" "}
                {form.targetDegree} en {form.desiredField} ({form.targetDeparture})
              </p>
            </div>

            <label className="flex items-start gap-3 text-sm text-slate-700 bg-amber-50/60 p-4 rounded-xl border border-amber-200">
              <input
                type="checkbox"
                className="mt-1"
                checked={form.consentGiven}
                onChange={(e) => update("consentGiven", e.target.checked)}
              />
              <span>
                J&apos;accepte que mes informations soient traitées par{" "}
                <strong>AFCALINK Travel</strong> dans le cadre du suivi de ma
                demande d&apos;orientation académique. Aucune pièce sensible
                (passeport, diplôme) n&apos;est exigée à cette étape.
              </span>
            </label>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* Navigation buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Précédent
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 rounded-xl bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
            >
              Suivant
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-gold-500 px-6 py-2.5 text-sm font-bold text-navy-900 hover:bg-gold-600 disabled:opacity-50"
            >
              {submitting ? "Envoi en cours..." : "Valider ma préinscription"}
            </button>
          )}
        </div>
      </div>

      <style jsx global>{`
        .input {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid #cbd5e1;
          padding: 0.625rem 0.875rem;
          font-size: 0.875rem;
          background: #ffffff;
          outline: none;
        }
        .input:focus {
          border-color: #0b4a99;
          box-shadow: 0 0 0 2px rgba(11, 74, 153, 0.15);
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}
