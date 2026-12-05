import { CROP_CONDITIONS, SYMPTOM_OPTIONS } from "../data/cropKnowledge";
import { CropCondition, DiagnosisResult, PlotContext } from "../types";

const KEYWORD_BOOSTS: Array<{ conditionId: string; keywords: string[] }> = [
  { conditionId: "paddy-blb", keywords: ["ooze", "stripe", "margin", "flood", "water"] },
  { conditionId: "paddy-blast", keywords: ["diamond", "spindle", "eye", "neck", "dew"] },
  { conditionId: "paddy-stem-borer", keywords: ["dead heart", "white ear", "hole", "pull", "borer"] },
  { conditionId: "paddy-bph", keywords: ["hopper", "burnt", "circle", "patch", "base"] },
  { conditionId: "paddy-khaira", keywords: ["rust", "zinc", "stunt", "brown", "khaira"] },
  { conditionId: "maize-faw", keywords: ["whorl", "sawdust", "frass", "faw", "caterpillar", "ragged"] },
  { conditionId: "maize-turcicum", keywords: ["cigar", "blight", "elliptical", "fog", "dew"] },
  { conditionId: "maize-stem-borer", keywords: ["pinhole", "shot", "tunnel", "stalk"] },
  { conditionId: "maize-nitrogen", keywords: ["yellow", "v-shape", "urea", "lower"] },
  { conditionId: "wheat-spot-blotch", keywords: ["oval", "blotch", "brown", "warm", "humid"] },
  { conditionId: "wheat-rust", keywords: ["powder", "orange", "yellow", "stripe", "rub"] },
  { conditionId: "wheat-aphids", keywords: ["aphid", "sticky", "honeydew", "ear", "green bug"] },
  { conditionId: "wheat-termites", keywords: ["termite", "mud", "root", "dry", "deemak"] },
  { conditionId: "potato-late-blight", keywords: ["fog", "white mold", "rot", "smell", "black", "wet"] },
  { conditionId: "potato-early-blight", keywords: ["ring", "target", "concentric", "lower"] },
  { conditionId: "potato-cutworm", keywords: ["cut", "night", "soil", "topple"] },
  { conditionId: "potato-aphid", keywords: ["curl", "mosaic", "aphid", "underside"] },
];

export function runOfflineTriage(params: {
  plot: PlotContext;
  selectedSymptoms: string[];
  weatherTags: string[];
  notes: string;
}): DiagnosisResult {
  const { plot, selectedSymptoms, weatherTags, notes } = params;
  const cropConditions = CROP_CONDITIONS.filter((c) => c.crop === plot.crop);
  const lowerNotes = notes.toLowerCase();
  const weatherJoined = weatherTags.join(" ").toLowerCase();

  const scored: Array<{ condition: CropCondition; score: number; matched: string[] }> =
    cropConditions.map((condition) => {
      let score = 0;
      const matched: string[] = [];

      // Direct symptom selection match
      for (const sId of selectedSymptoms) {
        if (condition.symptomIds.includes(sId)) {
          score += 55;
          const opt = SYMPTOM_OPTIONS.find((o) => o.id === sId);
          if (opt) matched.push(opt.label);
        }
      }

      // Weather trigger match
      const triggerLower = condition.seasonTrigger.toLowerCase();
      if (
        (weatherJoined.includes("fog") || weatherJoined.includes("dew")) &&
        (triggerLower.includes("fog") || triggerLower.includes("dew"))
      ) {
        score += 18;
      }
      if (
        weatherJoined.includes("water") &&
        (triggerLower.includes("flood") || triggerLower.includes("standing water"))
      ) {
        score += 16;
      }
      if (
        weatherJoined.includes("urea") &&
        (triggerLower.includes("urea") || triggerLower.includes("nitrogen"))
      ) {
        score += 16;
      }
      if (
        weatherJoined.includes("hot") &&
        (triggerLower.includes("dry") || triggerLower.includes("warm"))
      ) {
        score += 12;
      }

      // Keyword match in notes
      const boostEntry = KEYWORD_BOOSTS.find((b) => b.conditionId === condition.id);
      if (boostEntry && lowerNotes.trim().length > 0) {
        for (const kw of boostEntry.keywords) {
          if (lowerNotes.includes(kw)) {
            score += 15;
          }
        }
      }

      // Mild severity tie-breaker for high-urgency conditions
      if (condition.severity === "high") score += 2;

      return { condition, score, matched };
    });

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const confidenceScore = Math.min(94, Math.max(42, top.score));
  const confidence: DiagnosisResult["confidence"] =
    top.score >= 55 ? "High" : top.score >= 25 ? "Medium" : "Needs Field Check";

  const selectedLabels = selectedSymptoms
    .map((id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label)
    .filter(Boolean);

  const reasoningParts: string[] = [];
  if (selectedLabels.length > 0) {
    reasoningParts.push(
      `Matched your reported symptoms (${selectedLabels.join("; ")}) against the offline ICAR/BAU Sabour Bihar agronomy matrix.`
    );
  } else {
    reasoningParts.push(
      `No symptom chip was tapped, so this highlights the highest-risk Bihar threat for ${plot.crop.toUpperCase()} under your selected field conditions.`
    );
  }
  if (weatherTags.length > 0) {
    reasoningParts.push(`Active weather factor(s): ${weatherTags.join(", ")}.`);
  }

  return {
    source: "offline-engine",
    confidence,
    confidenceScore,
    primaryCondition: top.condition,
    aiReasoning: reasoningParts.join(" "),
    differentialNote: top.condition.whyNotOther,
    alternatives: scored.slice(1, 3).map((item) => ({
      name: item.condition.name,
      category: item.condition.category,
      reason: `Secondary possibility (${item.condition.localHint}) — check: ${item.condition.visualChecklist[0]}`,
    })),
    timestamp: new Date().toISOString(),
  };
}
