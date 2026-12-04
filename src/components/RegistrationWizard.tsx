"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  MessageCircle,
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
import { useLanguage } from "@/lib/i18n";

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
  fundingMode: "bourse_partielle",
  passport: "non",
  englishLevel: "debutant",
  frenchLevel: "courant",
  priorApplication: false,
  priorScholarship: false,
  priorScholarshipDetails: "",
  consentGiven: false,
};

export default function RegistrationWizard() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const urlCampaign = searchParams.get("campaign");
  const STEPS = [
    t("stepPersonal"),
    t("stepLocation"),
    t("stepAcademic"),
    t("stepProject"),
    t("stepExtra"),
    t("stepReview"),
  ];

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
      if (!form.lastName.trim()) return t("errLastName");
      if (!form.firstName.trim()) return t("errFirstName");
      if (!form.birthDate) return t("errBirthDate");
      if (!form.nationality.trim()) return t("errNationality");
      const cleanPhone = form.phone.replace(/\s+/g, "");
      if (cleanPhone.length < 8)
        return t("errPhone");
      const cleanWhatsapp = (
        form.whatsappSameAsPhone ? form.phone : form.whatsapp
      ).replace(/\s+/g, "");
      if (cleanWhatsapp.length < 8)
        return t("errWhatsapp");
      if (
        form.email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
      ) {
        return t("errEmail");
      }
    }

    if (currentStep === 1) {
      if (!form.region.trim()) return t("errRegion");
      if (!form.department.trim())
        return t("errDepartment");
      if (!form.city.trim())
        return t("errCity");
      if (!form.neighborhood.trim())
        return t("errNeighborhood");
      if (!form.currentInstitution.trim())
        return t("errUniversity");
    }

    if (currentStep === 2) {
      if (!form.lastDiploma.trim())
        return t("errDiploma");
      if (!form.academicField.trim())
        return t("errAcademicField");
    }

    if (currentStep === 3) {
      if (!form.destination)
        return t("errDestination");
      if (!form.targetDegree)
        return t("errTargetDegree");
      if (!form.desiredField.trim())
        return t("errDesiredField");
      if (!form.targetDeparture)
        return t("errDeparture");
      if (!form.fundingMode)
        return t("errFunding");
    }

    if (currentStep === 4) {
      if (!form.englishLevel)
        return t("errEnglish");
      if (!form.frenchLevel)
        return t("errFrench");
      if (form.priorScholarship && !form.priorScholarshipDetails.trim()) {
        return t("errScholarshipDetails");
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
      setError(t("errConsent"));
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
        setError(data.error || t("errSubmit"));
        return;
      }

      clearLocalDraft();

      // Dual destination (final flow):
      // 1) Admin dashboard — already saved via /api/registrations (Supabase)
      // 2) Agency WhatsApp — open chat with the filled form so the student can tap Send
      const agencyPhone = (
        process.env.NEXT_PUBLIC_AGENCY_WHATSAPP || ""
      ).replace(/\D/g, "");

      const fundingLabels: Record<string, string> = {
        bourse_partielle: t("fundingPartial"),
        bourse_complete: t("fundingComplete"),
        bourse_totale: t("fundingTotal"),
      };
      const destinationLabels: Record<string, string> = {
        chine: t("destChina"),
        canada: t("destCanada"),
        france: t("destFrance"),
      };
      const degreeLabels: Record<string, string> = {
        formation_professionnelle: t("degreeVocational"),
        licence: t("degreeLicence"),
        master: t("degreeMaster"),
        doctorat: t("degreePhd"),
        autre: t("degreeOther"),
      };

      let whatsappUrl: string | undefined;
      if (agencyPhone) {
        const lines = [
          `*NOUVELLE PRÉINSCRIPTION AFCALINK TRAVEL*`,
          `Référence : *${data.referenceCode}*`,
          `Campagne : ${form.campaignCode || "Direct"}`,
          ``,
          `*Candidat :* ${form.firstName} ${form.lastName} (${form.gender === "M" ? t("genderMale") : t("genderFemale")})`,
          `*Téléphone :* ${form.phone}`,
          `*WhatsApp :* ${payload.whatsapp}`,
          form.email ? `*E-mail :* ${form.email}` : null,
          `*Localisation :* ${form.city}${form.department ? `, ${form.department}` : ""}, ${form.region}`,
          form.currentInstitution
            ? `*Université :* ${form.currentInstitution}`
            : null,
          `*Diplôme / Niveau :* ${form.lastDiploma}${form.academicField ? ` (${form.academicField})` : ""}`,
          ``,
          `*Destination :* ${destinationLabels[form.destination] || form.destination}`,
          `*Niveau recherché :* ${degreeLabels[form.targetDegree] || form.targetDegree}`,
          `*Domaine :* ${form.desiredField}`,
          `*Départ envisagé :* ${form.targetDeparture}`,
          `*Financement :* ${fundingLabels[form.fundingMode] || form.fundingMode}`,
        ].filter(Boolean);

        whatsappUrl = `https://wa.me/${agencyPhone}?text=${encodeURIComponent(
          lines.join("\n")
        )}`;

        // Open WhatsApp immediately (same user gesture chain) so the app chat opens
        const popup = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
        if (!popup) {
          // Popup blocked → navigate this tab to WhatsApp
          window.location.assign(whatsappUrl);
          return;
        }
      }

      setResult({
        mode: "sent",
        referenceCode: data.referenceCode,
        whatsappUrl,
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
              {t("formSuccessTitle")}
            </h2>
            <p className="text-sm text-slate-600 mb-4 max-w-md mx-auto">
              {t("formSuccessBody")}
            </p>
            {result.whatsappUrl && (
              <a
                href={result.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 transition-colors shadow-sm"
              >
                <MessageCircle className="h-4 w-4" />
                {t("formWhatsAppCta")}
              </a>
            )}
          </>
        ) : (
          <>
            <CloudOff className="h-14 w-14 text-amber-500 mx-auto mb-4" />
            <h2 className="text-2xl font-extrabold text-navy-800 mb-2">
              {t("formQueuedTitle")}
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              {t("formQueuedBody")}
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
            {t("formNew")}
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
            {t("formSync")}
          </button>
        </div>
      )}

      {/* Progress */}
      <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
          <span>
            {t("formStepOf", { current: step + 1, total: STEPS.length })}{" "}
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
            {t("formCampaign")} :{" "}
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
              <Field label={t("labelLastName")}>
                <input
                  required
                  value={form.lastName}
                  onChange={(e) => update("lastName", e.target.value)}
                  className="input"
                  placeholder={t("phLastName")}
                />
              </Field>
              <Field label={t("labelFirstName")}>
                <input
                  required
                  value={form.firstName}
                  onChange={(e) => update("firstName", e.target.value)}
                  className="input"
                  placeholder={t("phFirstName")}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={t("labelGender")}>
                <select
                  value={form.gender}
                  onChange={(e) =>
                    update("gender", e.target.value as "M" | "F")
                  }
                  className="input"
                >
                  <option value="M">{t("genderMale")}</option>
                  <option value="F">{t("genderFemale")}</option>
                </select>
              </Field>
              <Field label={t("labelBirthDate")}>
                <input
                  type="date"
                  required
                  value={form.birthDate}
                  onChange={(e) => update("birthDate", e.target.value)}
                  className="input"
                />
              </Field>
              <Field label={t("labelNationality")}>
                <input
                  required
                  value={form.nationality}
                  onChange={(e) => update("nationality", e.target.value)}
                  className="input"
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("labelPhone")}>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  className="input"
                  placeholder={t("phPhone")}
                />
              </Field>
              <Field label={t("labelWhatsapp")}>
                <input
                  type="tel"
                  required
                  disabled={form.whatsappSameAsPhone}
                  value={form.whatsappSameAsPhone ? form.phone : form.whatsapp}
                  onChange={(e) => update("whatsapp", e.target.value)}
                  className="input disabled:bg-slate-100"
                  placeholder={t("phPhone")}
                />
                <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={form.whatsappSameAsPhone}
                    onChange={(e) =>
                      update("whatsappSameAsPhone", e.target.checked)
                    }
                  />
                  {t("labelWhatsappSame")}
                </label>
              </Field>
            </div>
            <Field label={t("labelEmail")}>
              <input
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                className="input"
                placeholder={t("phEmail")}
              />
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("labelRegion")}>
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

              <Field label={t("labelDepartment")}>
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
                    placeholder={t("phDepartment")}
                  />
                )}
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("labelCity")}>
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
                    placeholder={t("phCity")}
                  />
                )}
              </Field>
              <Field label={t("labelNeighborhood")}>
                <input
                  value={form.neighborhood}
                  onChange={(e) => update("neighborhood", e.target.value)}
                  className="input"
                />
              </Field>
            </div>

            <Field label={t("labelUniversity")}>
              <select
                value={form.currentInstitution}
                onChange={(e) => update("currentInstitution", e.target.value)}
                className="input"
              >
                <option value="">{t("labelSelectUniversity")}</option>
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
              <Field label={t("labelLastDiploma")}>
                <input
                  required
                  value={form.lastDiploma}
                  onChange={(e) => update("lastDiploma", e.target.value)}
                  className="input"
                  placeholder={t("phDiploma")}
                />
              </Field>
              <Field label={t("labelField")}>
                <input
                  value={form.academicField}
                  onChange={(e) => update("academicField", e.target.value)}
                  className="input"
                  placeholder={t("phAcademicField")}
                />
              </Field>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("labelDestination")}>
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
                  <option value="chine">{t("destChina")}</option>
                  <option value="canada">{t("destCanada")}</option>
                  <option value="france">{t("destFrance")}</option>
                </select>
              </Field>
              <Field label={t("labelTargetDegree")}>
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
                    {t("degreeVocational")}
                  </option>
                  <option value="licence">{t("degreeLicence")}</option>
                  <option value="master">{t("degreeMaster")}</option>
                  <option value="doctorat">{t("degreePhd")}</option>
                  <option value="autre">{t("degreeOther")}</option>
                </select>
              </Field>
            </div>
            <Field label={t("labelDesiredField")}>
              <input
                required
                value={form.desiredField}
                onChange={(e) => update("desiredField", e.target.value)}
                className="input"
                placeholder={t("phDesiredField")}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("labelDeparture")}>
                <select
                  value={form.targetDeparture}
                  onChange={(e) => update("targetDeparture", e.target.value)}
                  className="input"
                >
                  <option value="Mars 2027">{t("departureMarch")}</option>
                  <option value="Septembre 2027">{t("departureSept")}</option>
                </select>
              </Field>
              <Field label={t("labelFunding")}>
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
                  <option value="bourse_partielle">{t("fundingPartial")}</option>
                  <option value="bourse_complete">{t("fundingComplete")}</option>
                  <option value="bourse_totale">{t("fundingTotal")}</option>
                </select>
              </Field>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("labelEnglish")}>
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
                  <option value="debutant">{t("levelBeginner")}</option>
                  <option value="intermediaire">{t("levelIntermediate")}</option>
                  <option value="avance">{t("levelAdvanced")}</option>
                  <option value="courant">{t("levelFluent")}</option>
                </select>
              </Field>
              <Field label={t("labelFrench")}>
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
                  <option value="debutant">{t("levelBeginner")}</option>
                  <option value="intermediaire">{t("levelIntermediate")}</option>
                  <option value="avance">{t("levelAdvanced")}</option>
                  <option value="courant">{t("levelFluent")}</option>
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
                {t("labelPriorScholarship")}
              </label>
            </div>

            {form.priorScholarship && (
              <Field label={t("labelPriorScholarshipDetails")}>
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
                <strong>{t("reviewCandidate")} :</strong> {form.firstName}{" "}
                {form.lastName} (
                {form.gender === "M" ? t("genderMale") : t("genderFemale")})
              </p>
              <p>
                <strong>{t("reviewContact")} :</strong> {form.phone}
                {form.email ? ` • ${form.email}` : ""}
              </p>
              <p>
                <strong>{t("reviewLocation")} :</strong> {form.city}, {form.department ? `${form.department}, ` : ""}{form.region}
              </p>
              <p>
                <strong>{t("reviewDiploma")} :</strong> {form.lastDiploma}
              </p>
              <p>
                <strong>{t("reviewProject")} :</strong>{" "}
                {{
                  chine: t("destChina"),
                  canada: t("destCanada"),
                  france: t("destFrance"),
                }[form.destination] || form.destination}{" "}
                — {form.desiredField} (
                {form.targetDeparture === "Mars 2027"
                  ? t("departureMarch")
                  : t("departureSept")}
                )
              </p>
            </div>

            <label className="flex items-start gap-3 text-sm text-slate-700 bg-amber-50/60 p-4 rounded-xl border border-amber-200">
              <input
                type="checkbox"
                className="mt-1"
                checked={form.consentGiven}
                onChange={(e) => update("consentGiven", e.target.checked)}
              />
              <span>{t("labelConsent")}</span>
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
            {t("formPrev")}
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 rounded-xl bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
            >
              {t("formNext")}
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-gold-500 px-6 py-2.5 text-sm font-bold text-navy-900 hover:bg-gold-600 disabled:opacity-50"
            >
              {submitting ? t("formSubmitting") : t("formSubmit")}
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
