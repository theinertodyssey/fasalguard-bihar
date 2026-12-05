import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  ClipboardCopy,
  Droplets,
  Leaf,
  Printer,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  WifiOff,
  Store,
  Volume2,
  VolumeX,
  Hand,
  Sun,
  Bug,
  Scissors,
  FlaskConical,
  ShieldCheck,
} from "lucide-react";
import { CROPS } from "../data/cropKnowledge";
import { DiagnosisResult, PlotContext } from "../types";
import { calculateDosagePlan, formatNum } from "../utils/dosage";
import {
  isSpeechSupported,
  speakText,
  stopSpeaking,
} from "../utils/weatherAndSpeech";

interface StepTreatmentProps {
  plot: PlotContext;
  diagnosis: DiagnosisResult;
  onSaveLog: () => void;
  isSaved: boolean;
  onStartOver: () => void;
  onAdjustPlot: () => void;
  effectiveOnline: boolean;
}

const CATEGORY_STYLE: Record<
  string,
  { label: string; bg: string; text: string }
> = {
  fungal: {
    label: "Fungal Disease",
    bg: "bg-purple-100",
    text: "text-purple-900",
  },
  bacterial: {
    label: "Bacterial Disease",
    bg: "bg-rose-100",
    text: "text-rose-900",
  },
  insect: {
    label: "Insect Pest",
    bg: "bg-amber-100",
    text: "text-amber-950",
  },
  nutrient: {
    label: "Nutrient Deficiency",
    bg: "bg-teal-100",
    text: "text-teal-900",
  },
  viral: {
    label: "Viral Risk",
    bg: "bg-red-100",
    text: "text-red-900",
  },
  healthy: {
    label: "Healthy / No Chemical Needed",
    bg: "bg-emerald-100",
    text: "text-emerald-900",
  },
};

function IpmActionIcon({ text }: { text: string }) {
  const lower = text.toLowerCase();
  if (lower.includes("drain") || lower.includes("water") || lower.includes("irrigat")) {
    return <Droplets className="h-4 w-4 text-sky-700" />;
  }
  if (lower.includes("trap") || lower.includes("insect") || lower.includes("larva") || lower.includes("egg")) {
    return <Bug className="h-4 w-4 text-amber-700" />;
  }
  if (lower.includes("remove") || lower.includes("pull") || lower.includes("clip") || lower.includes("uproot")) {
    return <Scissors className="h-4 w-4 text-rose-700" />;
  }
  return <Leaf className="h-4 w-4 text-emerald-700" />;
}

export function StepTreatment({
  plot,
  diagnosis,
  onSaveLog,
  isSaved,
  onStartOver,
  onAdjustPlot,
  effectiveOnline,
}: StepTreatmentProps) {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechLoading, setSpeechLoading] = useState(false);

  const cond = diagnosis.primaryCondition;
  const plan = calculateDosagePlan(plot, cond);
  const cropName = CROPS.find((c) => c.id === plot.crop)?.name || plot.crop;
  const catStyle = CATEGORY_STYLE[cond.category] || CATEGORY_STYLE.fungal;

  const isYellowToxic = cond.toxicityClass.includes("Yellow");
  const isNoChemical = cond.toxicityClass.includes("None");

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const speechSummary = [
    `Diagnosis for ${cropName} in ${plot.district}: ${cond.name}.`,
    diagnosis.aiReasoning,
    `Warning: ${diagnosis.differentialNote}`,
    `Step 1 non-chemical actions: ${cond.ipmFirstSteps.join(". ")}.`,
    cond.dosePerAcreValue <= 0
      ? "No foliar chemical spray is needed for this condition."
      : `Step 2 dosage for your ${plot.landSize} ${plot.landUnit} plot: Ask the agro-dealer for ${cond.activeIngredient}. Mix ${formatNum(plan.dosePerTank, 1)} ${plan.doseUnit} per ${plot.tankSizeLiters} liter tank. You need ${formatNum(plan.tanksNeeded, 1)} tanks total, which is ${formatNum(plan.totalDoseNeeded, 1)} ${plan.doseUnit} total product. Estimated fair cost is ${plan.estimatedCostRangeINR[0]} to ${plan.estimatedCostRangeINR[1]} rupees. Wait ${cond.preHarvestIntervalDays} days before harvesting.`,
  ].join(" ");

  const handleToggleSpeech = () => {
    if (isSpeaking || speechLoading) {
      stopSpeaking();
      setIsSpeaking(false);
      setSpeechLoading(false);
      return;
    }
    void speakText(speechSummary, {
      preferNeural: effectiveOnline,
      onLoading: () => setSpeechLoading(true),
      onStart: () => {
        setSpeechLoading(false);
        setIsSpeaking(true);
      },
      onEnd: () => {
        setSpeechLoading(false);
        setIsSpeaking(false);
      },
    });
  };

  const shareText = [
    `FASALGUARD BIHAR — CROP ADVISORY`,
    `Crop: ${cropName} | District: ${plot.district}`,
    `Plot: ${plot.landSize} ${plot.landUnit} (${formatNum(plan.acres, 3)} Acres) | Tank: ${plot.tankSizeLiters}L`,
    `Diagnosis: ${cond.name} [${catStyle.label}]`,
    `Recommended Generic Molecule: ${cond.activeIngredient}`,
    cond.dosePerAcreValue > 0
      ? `Dose Per ${plot.tankSizeLiters}L Tank: ${formatNum(plan.dosePerTank, 1)} ${plan.doseUnit}`
      : `Spray Plan: No foliar chemical spray needed`,
    cond.dosePerAcreValue > 0
      ? `Total Tanks Needed: ${formatNum(plan.tanksNeeded, 1)} (${formatNum(plan.waterNeededLiters, 0)}L water)`
      : "",
    cond.dosePerAcreValue > 0
      ? `Total Quantity to Buy: ${formatNum(plan.totalDoseNeeded, 1)} ${plan.doseUnit}`
      : "",
    `Estimated Fair Cost: Rs ${plan.estimatedCostRangeINR[0]} - Rs ${plan.estimatedCostRangeINR[1]}`,
    `Pre-Harvest Wait (PHI): ${cond.preHarvestIntervalDays} days`,
    `Dealer Note: ${cond.dealerCheckNote}`,
  ]
    .filter(Boolean)
    .join("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-4">
      {/* Primary Diagnosis Card */}
      <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              diagnosis.source === "gemini-ai"
                ? "bg-emerald-100 text-emerald-900"
                : "bg-amber-100 text-amber-950"
            }`}
          >
            {diagnosis.source === "gemini-ai" ? (
              <>
                <Sparkles className="h-3 w-3" /> Gemini AI Verified
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" /> Offline Local Engine
              </>
            )}
          </span>

          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${catStyle.bg} ${catStyle.text}`}
            >
              {catStyle.label}
            </span>
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
              {diagnosis.confidence} ({diagnosis.confidenceScore}%)
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold leading-snug text-slate-900">
              {cond.name}
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Local Name: {cond.localHint} · <em>{cond.scientificName}</em>
            </p>
          </div>

          {isSpeechSupported() && (
            <button
              type="button"
              onClick={handleToggleSpeech}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition no-print ${
                isSpeaking
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "bg-[#12372A] text-white hover:bg-emerald-900"
              }`}
            >
              {speechLoading ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 animate-pulse" /> Loading Voice...
                </>
              ) : isSpeaking ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" /> Stop Voice
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" /> Read Aloud
                </>
              )}
            </button>
          )}
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
          {diagnosis.aiReasoning}
        </p>

        {/* Visual Comparison Strip: Farmer Photo + Reference Sample Images */}
        {(diagnosis.uploadedPhotoUrl ||
          (diagnosis.sampleImages && diagnosis.sampleImages.length > 0)) && (
          <div className="mt-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Visual Reference Photos (Compare With Your Field)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {diagnosis.uploadedPhotoUrl && (
                <div className="overflow-hidden rounded-lg border border-emerald-300 bg-white">
                  <img
                    src={diagnosis.uploadedPhotoUrl}
                    alt="Your uploaded crop photo"
                    className="h-24 w-full object-cover"
                  />
                  <p className="truncate px-2 py-1 text-[10px] font-bold text-emerald-900">
                    Your Field Photo
                  </p>
                </div>
              )}
              {diagnosis.sampleImages?.map((sample) => (
                <div
                  key={sample.url}
                  className="overflow-hidden rounded-lg border border-stone-200 bg-white"
                >
                  <img
                    src={sample.url}
                    alt={sample.caption}
                    loading="lazy"
                    onError={(e) => {
                      const card = e.currentTarget.parentElement;
                      if (card) card.style.display = "none";
                    }}
                    className="h-24 w-full object-cover"
                  />
                  <p
                    className="truncate px-2 py-1 text-[10px] font-medium text-slate-700"
                    title={`${sample.caption} (${sample.source})`}
                  >
                    {sample.caption}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Anti-Misdiagnosis Warning */}
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 p-3 text-xs text-rose-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
          <div>
            <p className="font-bold">Why Not Another Problem?</p>
            <p className="mt-0.5 leading-snug">{diagnosis.differentialNote}</p>
          </div>
        </div>

        {/* Field Confirmation Checklist */}
        <div className="mt-3 rounded-xl bg-stone-50 p-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
            Confirm Before Spraying
          </p>
          <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
            {cond.visualChecklist.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Step A: Free / Cultural IPM First with Visual Graphics */}
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <Leaf className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-emerald-950">
                Step 1: Low-Cost / Non-Chemical Field Actions First
              </h3>
              <p className="text-[11px] text-emerald-800">
                Do these free field checks before spending cash on sprays
              </p>
            </div>
          </div>
        </div>

        {/* Visual 3-Pillar IPM Strip */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="flex flex-col items-center rounded-xl bg-white p-2 text-center ring-1 ring-emerald-200">
            <Droplets className="h-5 w-5 text-sky-600" />
            <span className="mt-1 text-[10px] font-bold text-slate-800">
              1. Water &amp; Drain
            </span>
          </div>
          <div className="flex flex-col items-center rounded-xl bg-white p-2 text-center ring-1 ring-emerald-200">
            <Scissors className="h-5 w-5 text-rose-600" />
            <span className="mt-1 text-[10px] font-bold text-slate-800">
              2. Rogue / Remove
            </span>
          </div>
          <div className="flex flex-col items-center rounded-xl bg-white p-2 text-center ring-1 ring-emerald-200">
            <Bug className="h-5 w-5 text-amber-600" />
            <span className="mt-1 text-[10px] font-bold text-slate-800">
              3. Trap / Balance
            </span>
          </div>
        </div>

        <ul className="mt-3 space-y-2 text-xs text-emerald-950">
          {cond.ipmFirstSteps.map((step) => (
            <li
              key={step}
              className="flex items-start gap-2.5 rounded-xl bg-white/85 p-2.5 ring-1 ring-emerald-200/70"
            >
              <div className="mt-0.5 shrink-0 rounded-md bg-emerald-100 p-1">
                <IpmActionIcon text={step} />
              </div>
              <span className="leading-snug">{step}</span>
            </li>
          ))}
          {diagnosis.customAdvice?.map((tip) => (
            <li
              key={tip}
              className="flex items-start gap-2.5 rounded-xl bg-amber-50/90 p-2.5 font-medium ring-1 ring-amber-200"
            >
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span className="leading-snug">{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Step B: Exact Katha & Tank Calculator */}
      <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-emerald-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Step 2: Exact {plot.landUnit.toUpperCase()} &amp; Tank Dosage Plan
            </h3>
          </div>
          <button
            type="button"
            onClick={onAdjustPlot}
            className="text-xs font-semibold text-emerald-800 hover:underline no-print"
          >
            Adjust plot
          </button>
        </div>

        <p className="mt-1 text-xs text-slate-600">
          For{" "}
          <strong>
            {plot.landSize} {plot.landUnit}
          </strong>{" "}
          in <strong>{plot.district}</strong> ({formatNum(plan.acres, 3)} acres
          · {plot.tankSizeLiters}L tank):
        </p>

        {/* Big Numeric Grid */}
        {cond.dosePerAcreValue <= 0 ? (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-950">
            <p className="text-sm font-extrabold">
              No Foliar Chemical Spray Needed
            </p>
            <p className="mt-1 text-xs leading-snug text-emerald-900">
              Follow the cultural / IPM / seed-stage steps above. Do not spend
              money spraying pesticides on standing foliage for this condition.
            </p>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#12372A] p-3 text-white">
              <p className="text-[11px] font-medium text-emerald-200">
                Mix Per {plot.tankSizeLiters}L Tank
              </p>
              <p className="mt-0.5 text-2xl font-extrabold">
                {formatNum(plan.dosePerTank, 1)}{" "}
                <span className="text-sm font-semibold">{plan.doseUnit}</span>
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-3 text-amber-950 ring-1 ring-amber-200">
              <p className="text-[11px] font-semibold text-amber-800">
                Total Product to Buy
              </p>
              <p className="mt-0.5 text-2xl font-extrabold">
                {formatNum(plan.totalDoseNeeded, 1)}{" "}
                <span className="text-sm font-semibold">{plan.doseUnit}</span>
              </p>
            </div>

            <div className="rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
              <p className="text-[11px] font-semibold text-slate-600">
                Sprayer Tanks Needed
              </p>
              <p className="mt-0.5 text-base font-bold text-slate-900">
                {formatNum(plan.tanksNeeded, 1)} tanks{" "}
                <span className="text-xs font-normal text-slate-600">
                  ({formatNum(plan.waterNeededLiters, 0)}L water)
                </span>
              </p>
            </div>

            <div className="rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
              <p className="text-[11px] font-semibold text-slate-600">
                Est. Fair Plot Cost
              </p>
              <p className="mt-0.5 text-base font-bold text-slate-900">
                ₹{plan.estimatedCostRangeINR[0]} – ₹
                {plan.estimatedCostRangeINR[1]}
              </p>
            </div>
          </div>
        )}

        {/* Generic Molecule & Visual Mixing + PPE Graphics */}
        <div className="mt-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                <FlaskConical className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  ICAR / BAU Recommended Active Ingredient
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {cond.activeIngredient}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {cond.formulationExample}
                  {cond.dosePerAcreValue > 0 &&
                    ` · Label rate: ${cond.dosePerAcreValue} ${cond.doseUnit}/acre`}
                </p>
              </div>
            </div>

            {/* Visual WHO Toxicity Triangle */}
            <div className="flex shrink-0 flex-col items-center rounded-lg bg-white px-2.5 py-2 ring-1 ring-stone-200">
              <svg
                width="36"
                height="32"
                viewBox="0 0 36 32"
                aria-label="Toxicity classification diamond"
              >
                <polygon
                  points="18,2 34,16 18,30 2,16"
                  fill="#ffffff"
                  stroke="#334155"
                  strokeWidth="1.5"
                />
                <polygon
                  points="18,16 33,16 18,29 3,16"
                  fill={
                    isYellowToxic
                      ? "#F59E0B"
                      : isNoChemical
                      ? "#10B981"
                      : "#0284C7"
                  }
                />
              </svg>
              <span className="mt-1 text-[9px] font-bold uppercase text-slate-700">
                {isYellowToxic
                  ? "Class II"
                  : isNoChemical
                  ? "Safe/Bio"
                  : "Class III/IV"}
              </span>
            </div>
          </div>

          {cond.dosePerAcreValue > 0 && (
            <div className="mt-2.5 flex items-center gap-3 rounded-lg bg-emerald-900/5 px-3 py-2 text-xs text-slate-800">
              <svg
                width="36"
                height="36"
                viewBox="0 0 36 36"
                className="shrink-0"
                aria-label="Knapsack sprayer tank visual"
              >
                <rect
                  x="9"
                  y="9"
                  width="18"
                  height="22"
                  rx="4"
                  fill="#12372A"
                />
                <rect x="13" y="5" width="10" height="4" rx="1.5" fill="#D97706" />
                <rect
                  x="12"
                  y="16"
                  width="12"
                  height="11"
                  rx="2"
                  fill="#34D399"
                  fillOpacity="0.85"
                />
                <path
                  d="M27 14h4v14"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <div>
                <p className="font-bold text-slate-900">
                  Visual Mixing Guide ({plot.tankSizeLiters}L Knapsack Tank)
                </p>
                <p className="text-[11px] text-slate-700">
                  Half-fill tank with clean water &rarr; mix{" "}
                  <strong>
                    {formatNum(plan.dosePerTank, 1)} {plan.doseUnit}
                  </strong>{" "}
                  of medicine &rarr; top up to {plot.tankSizeLiters}L &rarr;
                  spray <strong>{formatNum(plan.tanksNeeded, 1)} tanks</strong>{" "}
                  across your plot.
                </p>
              </div>
            </div>
          )}

          {/* PPE & Anti-Fraud Visual Strip */}
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            <div className="flex items-center justify-center gap-1.5 rounded-lg bg-white px-2 py-1.5 text-[10px] font-bold text-slate-700 ring-1 ring-stone-200">
              <Hand className="h-3.5 w-3.5 text-emerald-700" /> Gloves &amp; Mask
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded-lg bg-white px-2 py-1.5 text-[10px] font-bold text-slate-700 ring-1 ring-stone-200">
              <Sun className="h-3.5 w-3.5 text-amber-600" /> Spray Late PM
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded-lg bg-white px-2 py-1.5 text-[10px] font-bold text-slate-700 ring-1 ring-stone-200">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-700" /> Generic Only
            </div>
          </div>

          <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-white p-2.5 text-xs text-slate-800 ring-1 ring-stone-200">
            <Store className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <span className="font-bold">At the Agro-Dealer Shop: </span>
              {cond.dealerCheckNote}
            </div>
          </div>
        </div>

        {/* Toxicity & PHI Safety */}
        <div
          className={`mt-3 rounded-xl border p-3 text-xs ${
            isYellowToxic
              ? "border-amber-300 bg-amber-50 text-amber-950"
              : isNoChemical
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : "border-sky-200 bg-sky-50 text-sky-950"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              Toxicity: {cond.toxicityClass}
            </span>
            <span>
              Wait Before Harvest (PHI):{" "}
              {cond.preHarvestIntervalDays === 0
                ? "None"
                : `${cond.preHarvestIntervalDays} days`}
            </span>
          </div>
          <p className="mt-1 text-[11px] opacity-90">
            {cond.sprayIntervalDays}
          </p>
          <ul className="mt-1.5 space-y-1 text-[11px]">
            {cond.safetyWarnings.map((w) => (
              <li key={w}>• {w}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Secondary / Differential Possibilities */}
      {diagnosis.alternatives.length > 0 && (
        <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Other Possibilities Checked
          </h3>
          <div className="mt-2 space-y-2">
            {diagnosis.alternatives.map((alt) => (
              <div
                key={alt.name}
                className="rounded-xl bg-stone-50 p-2.5 text-xs text-slate-700"
              >
                <span className="font-bold text-slate-900">{alt.name}</span>:{" "}
                {alt.reason}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Utility Actions */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 no-print">
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-stone-50"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700" /> Copied!
            </>
          ) : (
            <>
              <ClipboardCopy className="h-3.5 w-3.5" /> Copy Card
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onSaveLog}
          disabled={isSaved}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 disabled:opacity-60"
        >
          {isSaved ? (
            <>
              <Check className="h-3.5 w-3.5" /> Saved
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" /> Save Log
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-stone-50"
        >
          <Printer className="h-3.5 w-3.5" /> Print
        </button>

        <button
          type="button"
          onClick={onStartOver}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-[#12372A] px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-900"
        >
          <RotateCcw className="h-3.5 w-3.5" /> New Check
        </button>
      </div>
    </div>
  );
}
