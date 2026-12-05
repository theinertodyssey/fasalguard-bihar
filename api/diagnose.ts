interface ApiRequest {
  method?: string;
  body?: {
    crop?: string;
    district?: string;
    regionName?: string;
    selectedSymptomLabels?: string[];
    weatherTags?: string[];
    notes?: string;
    imageBase64?: string;
    candidateConditions?: Array<{
      id: string;
      name: string;
      category: string;
      localHint: string;
    }>;
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

async function callGeminiModel(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  parts: Array<Record<string, unknown>>;
}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent?key=${encodeURIComponent(params.apiKey)}`;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.15,
    responseMimeType: "application/json",
  };
  if (params.model.includes("3.5-flash") && !params.model.includes("lite")) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: params.systemInstruction }] },
      contents: [{ role: "user", parts: params.parts }],
      generationConfig,
    }),
  });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      fallback: true,
      error: "GEMINI_API_KEY is not configured on the server.",
    });
    return;
  }

  const body = req.body || {};
  const crop = body.crop || "paddy";
  const district = body.district || "Patna";
  const regionName = body.regionName || "Bihar";
  const symptoms = Array.isArray(body.selectedSymptomLabels)
    ? body.selectedSymptomLabels
    : [];
  const weather = Array.isArray(body.weatherTags) ? body.weatherTags : [];
  const notes = (body.notes || "").toString().slice(0, 800);
  const candidates = Array.isArray(body.candidateConditions)
    ? body.candidateConditions
    : [];
  const hasImage = Boolean(body.imageBase64 && body.imageBase64.length > 20);

  const systemInstruction = `You are a senior Bihar agricultural plant pathologist & entomologist aligned with ICAR and Bihar Agricultural University (BAU, Sabour).
Your highest priority is DIAGNOSTIC SPECIFICITY and ACCURACY so smallholder farmers never spray the wrong chemical.
Rules:
1. If an image is provided, inspect the visual lesion shape, color, margin, powdery/ooze texture, insect/larva/frass presence, or healthy green tissue FIRST.
2. NEVER give vague/generic names like "Leaf Spot", "Fungal Infection", or "Crop Disease". Always name the EXACT pathogen, pest, nutrient deficiency, or healthy state (including scientific name).
3. Only set "matchedConditionId" to a candidate ID if the evidence genuinely matches that exact condition. NEVER force-fit an unrelated preset! If the image/report shows a different specific condition (e.g., False Smut, Powdery Mildew, Downy Mildew, Mosaic Virus, Potassium Deficiency, Sunscald, or a Healthy Leaf), set "matchedConditionId": "custom" and fill "customCondition" completely with ICAR-aligned dosage and IPM details.
4. If the leaf in the photo looks healthy or shows a different crop than selected, explicitly state that and recommend 0 chemical spray.`;

  const promptText = `Analyze this Bihar crop report and return ONLY valid JSON.

Field Context:
- Selected Crop: ${crop}
- District / Zone: ${district}, ${regionName}
- Photo Attached: ${hasImage ? "YES (inspect image carefully!)" : "NO"}
- Farmer-selected symptom chips: ${symptoms.length ? symptoms.join("; ") : "None selected"}
- Weather / Field factors: ${weather.length ? weather.join("; ") : "None specified"}
- Farmer notes: ${notes || "None"}

Verified Bihar Reference Conditions for ${crop} (use ID ONLY on an exact match; otherwise use "custom"):
${candidates.map((c) => `- id: "${c.id}" | ${c.name} (${c.category}, local: ${c.localHint})`).join("\n")}

Return JSON with this exact shape:
{
  "matchedConditionId": "exact candidate id from list above OR \"custom\"",
  "confidence": "High" | "Medium" | "Needs Field Check",
  "confidenceScore": number (45 to 98),
  "reasoning": "2-3 specific English sentences describing the exact visual/symptom evidence observed and why it confirms this diagnosis in Bihar",
  "differentialNote": "1-2 sentences warning what lookalike NOT to confuse this with (e.g. Bacterial vs Fungal vs Nutrient vs Healthy)",
  "customAdvice": ["2-3 specific actionable steps tailored to ${district} and the reported symptoms/photo"],
  "alternatives": [
    {
      "name": "Specific secondary possibility (exact name)",
      "category": "fungal" | "bacterial" | "insect" | "nutrient" | "viral" | "healthy",
      "reason": "1 concise sentence on how to distinguish it in the field"
    }
  ],
  "customCondition": {
    "name": "Only required when matchedConditionId is \"custom\" — exact specific name (e.g. Rice False Smut, Healthy Paddy Leaf, Potassium Deficiency)",
    "localHint": "Hindi/Bihar local name",
    "scientificName": "Exact scientific name or Abiotic / Healthy",
    "category": "fungal" | "bacterial" | "insect" | "nutrient" | "viral" | "healthy",
    "severity": "high" | "moderate" | "low",
    "visualChecklist": ["2 concrete visual signs to confirm in the field"],
    "ipmFirstSteps": ["2-3 cultural/IPM non-chemical steps first"],
    "activeIngredient": "Generic ICAR-recommended molecule (or 'No chemical spray needed' if healthy/cultural)",
    "formulationExample": "Generic formulation strength",
    "dosePerAcreValue": number (0 if no spray needed, otherwise standard ICAR ml or g per acre),
    "doseUnit": "ml" | "g",
    "waterLitersPerAcre": 200,
    "sprayIntervalDays": "Clear spray timing/threshold instruction",
    "estimatedCostPerAcreINR": [minINR, maxINR],
    "toxicityClass": "None (Cultural/Bio)" | "Green (Slightly Toxic - Class IV)" | "Blue (Moderately Toxic - Class III)" | "Yellow (Highly Toxic - Class II)",
    "preHarvestIntervalDays": number,
    "safetyWarnings": ["1-2 practical safety notes"],
    "dealerCheckNote": "Short tip to prevent agro-dealer upselling"
  }
}`;

  const parts: Array<Record<string, unknown>> = [{ text: promptText }];
  if (hasImage && body.imageBase64) {
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: body.imageBase64,
      },
    });
  }

  const primaryModel = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const fallbackModels = [primaryModel, "gemini-3.5-flash-lite", "gemini-flash-latest"].filter(
    (v, i, a) => a.indexOf(v) === i
  );

  let lastError = "Failed to reach Gemini API";

  for (const model of fallbackModels) {
    try {
      const response = await callGeminiModel({
        apiKey,
        model,
        systemInstruction,
        parts,
      });

      if (!response.ok) {
        const errText = await response.text();
        lastError = `Gemini (${model}) error ${response.status}: ${errText.slice(0, 220)}`;
        continue;
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      const parsed = JSON.parse(rawText);
      res.status(200).json({ ok: true, modelUsed: model, result: parsed });
      return;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Gemini request failed";
    }
  }

  res.status(502).json({
    fallback: true,
    error: lastError,
  });
}
