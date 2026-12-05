import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/supabase/server";

const registrationSchema = z.object({
  clientSubmissionId: z.string().uuid().optional(),
  source: z.string().default("direct"),
  campaignCode: z.string().optional().default("NORD-2026-01"),
  registeredBy: z.string().optional().default(""),

  lastName: z.string().min(1, "Nom requis"),
  firstName: z.string().min(1, "Prénom requis"),
  gender: z.enum(["M", "F"]),
  birthDate: z.string().optional().default(""),
  nationality: z.string().min(1, "Nationalité requise"),
  phone: z.string().min(8, "Numéro de téléphone invalide"),
  whatsapp: z.string().optional().default(""),
  email: z.string().email("E-mail invalide").or(z.literal("")).optional(),

  region: z.string().min(1, "Région requise"),
  department: z.string().optional().default(""),
  city: z.string().min(1, "Ville / Arrondissement requis"),
  neighborhood: z.string().optional().default(""),
  currentInstitution: z.string().optional().default(""),

  lastDiploma: z.string().min(1, "Dernier diplôme requis"),
  academicField: z.string().optional().default(""),

  destination: z.enum(["chine", "canada", "france"]),
  targetDegree: z
    .enum([
      "formation_professionnelle",
      "licence",
      "master",
      "doctorat",
      "autre",
    ])
    .optional()
    .default("licence"),
  desiredField: z.string().min(1, "Domaine souhaité requis"),
  targetDeparture: z.string().min(1, "Période de départ requise"),
  fundingMode: z
    .enum(["bourse_partielle", "bourse_complete", "bourse_totale"])
    .optional()
    .default("bourse_partielle"),

  passport: z.enum(["oui", "non", "en_cours"]).optional().default("non"),
  englishLevel: z
    .enum(["debutant", "intermediaire", "avance", "courant"])
    .optional()
    .default("debutant"),
  frenchLevel: z
    .enum(["debutant", "intermediaire", "avance", "courant"])
    .optional()
    .default("courant"),
  priorScholarship: z.boolean().optional().default(false),
  priorScholarshipDetails: z.string().optional().default(""),

  consentGiven: z.literal(true, {
    errorMap: () => ({ message: "Le consentement est obligatoire." }),
  }),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registrationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Veuillez vérifier les champs obligatoires du formulaire.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const supabase = createServiceRoleClient();

    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "Configuration Supabase manquante sur le serveur (.env.local).",
        },
        { status: 503 }
      );
    }

    // 1. Check idempotency if clientSubmissionId was provided
    if (d.clientSubmissionId) {
      const { data: existingReg } = await supabase
        .from("registrations")
        .select("reference_code")
        .eq("client_submission_id", d.clientSubmissionId)
        .maybeSingle();

      if (existingReg) {
        return NextResponse.json({
          referenceCode: existingReg.reference_code,
          status: "already_synced",
        });
      }
    }

    // 2. Resolve campaign by code
    let campaignId: string | null = null;
    if (d.campaignCode) {
      const { data: campaign } = await supabase
        .from("campaigns")
        .select("id")
        .eq("code", d.campaignCode)
        .maybeSingle();
      campaignId = campaign?.id ?? null;
    }

    // 3. Detect potential duplicate safely (never auto-delete; flag for admin review)
    const cleanPhone = d.phone.replace(/\s+/g, "");
    let existingStudentId: string | null = null;

    const { data: phoneMatch } = await supabase
      .from("students")
      .select("id")
      .eq("phone", cleanPhone)
      .limit(1)
      .maybeSingle();

    if (phoneMatch?.id) {
      existingStudentId = phoneMatch.id;
    } else if (d.email?.trim()) {
      const { data: emailMatch } = await supabase
        .from("students")
        .select("id")
        .ilike("email", d.email.trim())
        .limit(1)
        .maybeSingle();
      existingStudentId = emailMatch?.id ?? null;
    }

    // 4. Insert student record
    const { data: student, error: studentError } = await supabase
      .from("students")
      .insert({
        last_name: d.lastName.trim(),
        first_name: d.firstName.trim(),
        gender: d.gender,
        birth_date: d.birthDate || null,
        nationality: d.nationality.trim(),
        phone: cleanPhone,
        whatsapp: (d.whatsapp || d.phone).replace(/\s+/g, ""),
        email: d.email?.trim() || null,
        region: d.region,
        department: d.department || null,
        city: d.city.trim(),
        neighborhood: d.neighborhood || null,
        current_institution: d.currentInstitution || null,
        last_diploma: d.lastDiploma,
        academic_field: d.academicField || null,
        destination: d.destination,
        target_degree: d.targetDegree,
        desired_field: d.desiredField.trim(),
        target_departure: d.targetDeparture,
        funding_mode: d.fundingMode,
        passport: d.passport,
        english_level: d.englishLevel,
        french_level: d.frenchLevel,
        prior_application: false,
        prior_scholarship: d.priorScholarship,
        prior_scholarship_details: d.priorScholarshipDetails || null,
        consent_given: true,
        consent_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (studentError || !student) {
      console.error("[POST /api/registrations] studentError:", studentError);
      return NextResponse.json(
        {
          error:
            studentError?.message ||
            "Erreur lors de l'enregistrement du profil étudiant.",
        },
        { status: 500 }
      );
    }

    // 5. Insert registration + initial follow-up
    const { data: registration, error: regError } = await supabase
      .from("registrations")
      .insert({
        student_id: student.id,
        campaign_id: campaignId,
        source: d.source,
        registered_by: d.registeredBy || null,
        potential_duplicate: Boolean(existingStudentId),
        duplicate_of_student_id: existingStudentId,
        client_submission_id: d.clientSubmissionId ?? null,
      })
      .select("id, reference_code")
      .single();

    if (regError || !registration) {
      console.error("[POST /api/registrations] regError:", regError);
      return NextResponse.json(
        {
          error:
            regError?.message ||
            "Erreur lors de la création de la fiche d'inscription.",
        },
        { status: 500 }
      );
    }

    const { error: followUpError } = await supabase.from("follow_ups").insert({
      registration_id: registration.id,
      status: "nouveau",
    });

    if (followUpError) {
      console.error("[POST /api/registrations] followUpError:", followUpError);
    }

    return NextResponse.json(
      {
        referenceCode: registration.reference_code,
        status: "created",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/registrations] unexpected error:", err);
    return NextResponse.json(
      { error: "Erreur serveur inattendue." },
      { status: 500 }
    );
  }
}
