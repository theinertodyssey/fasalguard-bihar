import { CROP_CONDITIONS, SYMPTOM_OPTIONS } from "../data/cropKnowledge";
import { CropCondition, DiagnosisResult, PlotContext } from "../types";

const KEYWORD_BOOSTS: Array<{ conditionId: string; keywords: string[] }> = [
  { conditionId: "paddy-blb", keywords: ["ooze", "stripe", "streak", "margin", "wavy", "blb", "bacterial"] },
  { conditionId: "paddy-blast", keywords: ["diamond", "spindle", "eye", "neck", "blast", "grey center"] },
  { conditionId: "paddy-sheath-blight", keywords: ["sheath", "snakeskin", "banded", "waterline", "sclerotia"] },
  { conditionId: "paddy-brown-spot", keywords: ["sesame", "brown spot", "dot", "halo", "potash"] },
  { conditionId: "paddy-leaf-folder", keywords: ["fold", "roll", "stitched", "scrape", "transparent"] },
  { conditionId: "paddy-stem-borer", keywords: ["dead heart", "white ear", "hole", "pull", "borer"] },
  { conditionId: "paddy-bph", keywords: ["hopper", "burnt", "circle", "patch", "base", "bph"] },
  { conditionId: "paddy-khaira", keywords: ["rust", "zinc", "stunt", "khaira", "rusty"] },
  { conditionId: "maize-faw", keywords: ["whorl", "sawdust", "frass", "faw", "armyworm", "ragged"] },
  { conditionId: "maize-turcicum", keywords: ["cigar", "turcicum", "elliptical", "long lesion"] },
  { conditionId: "maize-maydis", keywords: ["maydis", "rectangular", "tan", "vein", "small spot"] },
  { conditionId: "maize-stem-borer", keywords: ["pinhole", "shot", "tunnel", "stalk", "borer"] },
  { conditionId: "maize-nitrogen", keywords: ["yellow", "v-shape", "urea", "lower", "nitrogen"] },
  { conditionId: "wheat-spot-blotch", keywords: ["oval", "blotch", "brown", "warm", "humid", "shrivel"] },
  { conditionId: "wheat-rust", keywords: ["powder", "orange", "yellow", "stripe", "rub", "rust"] },
  { conditionId: "wheat-aphids", keywords: ["aphid", "sticky", "honeydew", "ear", "green bug", "mahu"] },
  { conditionId: "wheat-termites", keywords: ["termite", "mud", "root", "dry", "deemak"] },
  { conditionId: "potato-late-blight", keywords: ["fog", "white mold", "rot", "smell", "black", "wet", "late blight"] },
  { conditionId: "potato-early-blight", keywords: ["ring", "target", "concentric", "bullseye", "early blight"] },
  { conditionId: "potato-black-scurf", keywords: ["scurf", "crust", "tuber", "skin", "canker", "rhizoctonia"] },
  { conditionId: "potato-cutworm", keywords: ["cut", "night", "soil", "topple", "cutworm"] },
  { conditionId: "potato-aphid", keywords: ["curl", "mosaic", "aphid", "underside", "viral"] },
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

  const scored: Array<{ condition: CropCondition; score: number }> =
    cropConditions.map((condition) => {
      let score = 0;

      for (const sId of selectedSymptoms) {
        if (condition.symptomIds.includes(sId)) {
          score += 55;
        }
      }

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

      const boostEntry = KEYWORD_BOOSTS.find((b) => b.conditionId === condition.id);
      if (boostEntry && lowerNotes.trim().length > 0) {
        for (const kw of boostEntry.keywords) {
          if (lowerNotes.includes(kw)) {
            score += 20;
          }
        }
        // Check name/localHint tokens too
        const nameTokens = `${condition.name} ${condition.localHint}`
          .toLowerCase()
          .split(/\W+/)
          .filter((t) => t.length >= 4);
        for (const tok of nameTokens) {
          if (lowerNotes.includes(tok)) score += 12;
        }
      }

      if (condition.severity === "high") score += 1;

      return { condition, score };
    });

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const confidenceScore = Math.min(94, Math.max(38, top.score));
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
  } else if (notes.trim().length > 0) {
    reasoningParts.push(
      `Matched your field note keywords against the offline ICAR/BAU Sabour Bihar agronomy matrix.`
    );
  } else {
    reasoningParts.push(
      `No symptom chip or field note was entered, so offline triage shows the top seasonal Bihar risk for ${plot.crop.toUpperCase()}. Tap matching symptoms on Step 2 to narrow it down.`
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
    sampleImages: [
      {
        url: `/images/conditions/${top.condition.id}.jpg`,
        caption: `${top.condition.name} (Offline Reference)`,
        source: "Local Offline Library",
      },
    ],
    alternatives: scored.slice(1, 3).map((item) => ({
      name: item.condition.name,
      category: item.condition.category,
      reason: `Secondary possibility (${item.condition.localHint}) — check: ${item.condition.visualChecklist[0]}`,
    })),
    timestamp: new Date().toISOString(),
  };
}
