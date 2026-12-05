export type CropId = "paddy" | "wheat" | "maize" | "potato";

export type LandUnit = "katha" | "bigha" | "decimal" | "acre";

export type ConditionCategory =
  | "fungal"
  | "bacterial"
  | "insect"
  | "nutrient"
  | "viral"
  | "healthy";

export type ToxicityClass =
  | "None (Cultural/Bio)"
  | "Green (Slightly Toxic - Class IV)"
  | "Blue (Moderately Toxic - Class III)"
  | "Yellow (Highly Toxic - Class II)";

export interface PlotContext {
  crop: CropId;
  regionId: string;
  district: string;
  landUnit: LandUnit;
  landSize: number;
  kathaSqFt: number;
  tankSizeLiters: number;
}

export interface SampleImage {
  url: string;
  caption: string;
  source: string;
}

export interface CropCondition {
  id: string;
  crop: CropId;
  name: string;
  localHint: string;
  scientificName: string;
  imageUrl?: string;
  category: ConditionCategory;
  severity: "high" | "moderate" | "low";
  seasonTrigger: string;
  affectedParts: string[];
  symptomIds: string[];
  visualChecklist: string[];
  whyNotOther: string;
  ipmFirstSteps: string[];
  activeIngredient: string;
  formulationExample: string;
  dosePerAcreValue: number; // in ml or grams per acre (0 if no chemical needed)
  doseUnit: "ml" | "g";
  waterLitersPerAcre: number;
  sprayIntervalDays: string;
  estimatedCostPerAcreINR: [number, number];
  toxicityClass: ToxicityClass;
  preHarvestIntervalDays: number;
  safetyWarnings: string[];
  dealerCheckNote: string;
}

export interface SymptomOption {
  id: string;
  crop: CropId;
  part: "Leaf" | "Stem / Whorl" | "Panicle / Ear / Tuber" | "Whole Patch";
  label: string;
  detail: string;
  imageUrl?: string;
}

export interface DiagnosisResult {
  source: "gemini-ai" | "offline-engine";
  confidence: "High" | "Medium" | "Needs Field Check";
  confidenceScore: number;
  primaryCondition: CropCondition;
  aiReasoning: string;
  differentialNote: string;
  customAdvice?: string[];
  sampleImages?: SampleImage[];
  uploadedPhotoUrl?: string;
  alternatives: Array<{
    name: string;
    category: ConditionCategory;
    reason: string;
  }>;
  timestamp: string;
}

export interface SavedFieldRecord {
  id: string;
  createdAt: string;
  plot: PlotContext;
  selectedSymptoms: string[];
  notes: string;
  diagnosis: DiagnosisResult;
}

export interface QueuedPhotoCheck {
  id: string;
  createdAt: string;
  plot: PlotContext;
  selectedSymptoms: string[];
  weatherTags: string[];
  notes: string;
  imageBase64?: string;
}
