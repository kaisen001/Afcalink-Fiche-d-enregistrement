export type CampaignStatus = "en_preparation" | "active" | "terminee";
export type DestinationChoice = "chine" | "canada" | "france";
export type TargetLevel =
  | "formation_professionnelle"
  | "licence"
  | "master"
  | "doctorat"
  | "autre";
export type FundingMode =
  | "bourse_complete"
  | "bourse_partielle"
  | "autofinancement";
export type PassportStatus = "oui" | "non" | "en_cours";
export type LanguageLevel = "debutant" | "intermediaire" | "avance" | "courant";
export type FollowUpStatus =
  | "nouveau"
  | "a_contacter"
  | "contacte"
  | "interesse"
  | "dossier_en_cours"
  | "converti"
  | "non_interesse";

export interface RegistrationFormData {
  // Campaign context
  campaignCode: string;
  registeredBy: string;

  // Step 1: Personal info
  lastName: string;
  firstName: string;
  gender: "M" | "F";
  birthDate: string;
  nationality: string;
  phone: string;
  whatsappSameAsPhone: boolean;
  whatsapp: string;
  email: string;

  // Step 2: Location
  region: string;
  department: string;
  city: string;
  neighborhood: string;
  currentInstitution: string;

  // Step 3: Academic background
  lastDiploma: string;
  bacSeries: string;
  academicField: string;
  diplomaInstitution: string;
  graduationYear: string;
  gradeOrMention: string;

  // Step 4: Study project
  destination: DestinationChoice;
  targetDegree: TargetLevel;
  desiredField: string;
  targetDeparture: string;
  fundingMode: FundingMode;

  // Step 5: Additional info
  passport: PassportStatus;
  englishLevel: LanguageLevel;
  frenchLevel: LanguageLevel;
  priorApplication: boolean;
  priorScholarship: boolean;
  priorScholarshipDetails: string;

  // Step 6: Consent
  consentGiven: boolean;
}

export type SyncState =
  | "brouillon_local"
  | "en_attente"
  | "envoye"
  | "erreur";

export interface QueuedRegistration {
  clientSubmissionId: string;
  data: RegistrationFormData;
  state: SyncState;
  createdAt: string;
  lastError?: string;
  referenceCode?: string;
}
