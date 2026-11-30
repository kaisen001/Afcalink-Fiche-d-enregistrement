"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Globe,
  ShieldCheck,
  ArrowRight,
  Landmark,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import ComicBurstBadge from "@/components/ComicBurstBadge";

const HERO_SLIDES = [
  {
    id: "china",
    image: "/images/slide-china.png",
    alt: "Cérémonie de remise des diplômes en Chine",
    badgeFr: "Destination Chine • Bourses & Universités",
    badgeEn: "Destination China • Scholarships & Universities",
    titlePrefixFr: "Étudiez en ",
    titleHighlightFr: "Chine",
    titleSuffixFr: " avec AFCALINK Travel",
    titlePrefixEn: "Study in ",
    titleHighlightEn: "China",
    titleSuffixEn: " with AFCALINK Travel",
    descFr:
      "Programmes en anglais ou chinois, bourses gouvernementales et universitaires pour la Licence, le Master et le Doctorat.",
    descEn:
      "Programs in English or Chinese, government and university scholarships for Bachelor's, Master's, and PhD degrees.",
  },
  {
    id: "canada",
    image: "/images/slide-canada.jpg",
    alt: "Étudiants internationaux au Canada",
    badgeFr: "Destination Canada • Universités & Collèges",
    badgeEn: "Destination Canada • Universities & Colleges",
    titlePrefixFr: "Construisez votre avenir au ",
    titleHighlightFr: "Canada",
    titleSuffixFr: "",
    titlePrefixEn: "Build your future in ",
    titleHighlightEn: "Canada",
    titleSuffixEn: "",
    descFr:
      "Accompagnement personnalisé vers les universités et collèges canadiens, choix de filière et préparation du dossier académique.",
    descEn:
      "Personalized guidance to Canadian universities and colleges, program selection, and academic application preparation.",
  },
  {
    id: "france",
    image: "/images/slide-france.png",
    alt: "Étudiants devant la Tour Eiffel en France",
    badgeFr: "Destination France • Grandes Écoles & Universités",
    badgeEn: "Destination France • Universities & Grandes Écoles",
    titlePrefixFr: "Réussissez vos études en ",
    titleHighlightFr: "France",
    titleSuffixFr: "",
    titlePrefixEn: "Succeed in your studies in ",
    titleHighlightEn: "France",
    titleSuffixEn: "",
    descFr:
      "Accédez aux universités publiques et grandes écoles françaises avec un suivi dédié de la préinscription jusqu'au départ.",
    descEn:
      "Access French public universities and grandes écoles with dedicated support from pre-registration to departure.",
  },
];

export default function HomePage() {
  const { lang } = useLanguage();
  const isFr = lang === "fr";
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const current = HERO_SLIDES[activeSlide];

  const goPrev = () =>
    setActiveSlide(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
    );
  const goNext = () =>
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);

  return (
    <div>
      {/* Hero Carousel */}
      <section className="relative bg-navy-900 text-white overflow-hidden min-h-[380px] sm:min-h-[480px] md:min-h-[540px] lg:min-h-[600px] flex items-center">
        {HERO_SLIDES.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.alt}
            className={`absolute inset-0 h-full w-full object-cover object-[center_25%] transition-opacity duration-700 ${
              idx === activeSlide ? "opacity-55" : "opacity-0 pointer-events-none"
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-navy-900/70 via-navy-900/50 to-navy-900/85" />

        {/* Left / Right Arrows */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Slide précédent"
          className="inline-flex absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-navy-900/60 border border-white/25 text-white hover:bg-navy-800 transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Slide suivant"
          className="inline-flex absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-navy-900/60 border border-white/25 text-white hover:bg-navy-800 transition-colors"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Slide Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-10 sm:px-14 py-14 sm:py-24 text-center">
          <div className="mb-5">
            <ComicBurstBadge
              text={isFr ? "CAMPAGNE GRAND NORD" : "GRAND NORTH CAMPAIGN"}
            />
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4">
            {isFr ? (
              <>
                {current.titlePrefixFr}
                <span className="text-gold-500">{current.titleHighlightFr}</span>
                {current.titleSuffixFr}
              </>
            ) : (
              <>
                {current.titlePrefixEn}
                <span className="text-gold-500">{current.titleHighlightEn}</span>
                {current.titleSuffixEn}
              </>
            )}
          </h1>
          <p className="text-slate-100 text-base sm:text-lg max-w-2xl mx-auto mb-8">
            {isFr ? current.descFr : current.descEn}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/inscription"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gold-500 px-6 py-3.5 text-navy-900 font-bold hover:bg-gold-600 transition-colors shadow-lg"
            >
              {isFr ? "Commencer ma préinscription" : "Start my pre-registration"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Dots */}
          <div className="mt-8 flex items-center justify-center gap-2.5">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveSlide(idx)}
                aria-label={`Afficher ${slide.id}`}
                className={`h-2.5 rounded-full transition-all ${
                  idx === activeSlide
                    ? "w-8 bg-gold-500"
                    : "w-2.5 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Visual Destination & Student Cards */}
      <section className="max-w-5xl mx-auto px-4 py-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-white overflow-hidden shadow-sm border border-slate-200 flex flex-col">
          <img
            src="/images/china-buildings.jpg"
            alt="Universités et villes en Chine"
            className="aspect-[16/10] w-full object-cover"
          />
          <div className="p-5 flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Globe className="h-5 w-5 text-gold-500 shrink-0" />
              <h2 className="font-bold text-base text-navy-800">
                {isFr ? "Étudier en Chine" : "Study in China"}
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              {isFr
                ? "Programmes en anglais ou chinois, bourses gouvernementales et universitaires (Licence, Master, Doctorat)."
                : "Programs in English or Chinese, government and university scholarships (Bachelor's, Master's, PhD)."}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white overflow-hidden shadow-sm border border-slate-200 flex flex-col">
          <img
            src="/images/canada-campus.jpg"
            alt="Études et campus au Canada"
            className="aspect-[16/10] w-full object-cover"
          />
          <div className="p-5 flex-1">
            <div className="flex items-center gap-2 mb-2">
              <GraduationCap className="h-5 w-5 text-gold-500 shrink-0" />
              <h2 className="font-bold text-base text-navy-800">
                {isFr ? "Étudier au Canada" : "Study in Canada"}
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              {isFr
                ? "Accompagnement vers les universités et collèges canadiens, orientation de filière et dossier académique."
                : "Guidance to Canadian universities and colleges, program selection, and academic application support."}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white overflow-hidden shadow-sm border border-slate-200 flex flex-col">
          <img
            src="/images/france-campus.jpg"
            alt="Études et universités en France"
            className="aspect-[16/10] w-full object-cover"
          />
          <div className="p-5 flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Landmark className="h-5 w-5 text-gold-500 shrink-0" />
              <h2 className="font-bold text-base text-navy-800">
                {isFr ? "Étudier en France" : "Study in France"}
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              {isFr
                ? "Universités publiques, grandes écoles et accompagnement complet pour votre projet d'études en France."
                : "Public universities, grandes écoles, and full guidance for your higher education project in France."}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white overflow-hidden shadow-sm border border-slate-200 flex flex-col">
          <img
            src="/images/china-students.jpg"
            alt="Étudiants accompagnés par AFCALINK Travel"
            className="aspect-[16/10] w-full object-cover"
          />
          <div className="p-5 flex-1">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="h-5 w-5 text-gold-500 shrink-0" />
              <h2 className="font-bold text-base text-navy-800">
                {isFr ? "Accompagnement simple" : "Simple process"}
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              {isFr
                ? "Préinscription rapide en 6 étapes, sans compte requis et sans pièce sensible. Suivi direct sur WhatsApp."
                : "Fast 6-step pre-registration with no account or sensitive documents required. Direct follow-up on WhatsApp."}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
