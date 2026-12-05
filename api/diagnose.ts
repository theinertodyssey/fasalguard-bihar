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

interface SampleImage {
  url: string;
  caption: string;
  source: string;
}

async function fetchWikiSummaryImage(title: string): Promise<SampleImage | null> {
  if (!title || title.length < 3) return null;
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 2200);
    const resp = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        title.replace(/\s+/g, "_")
      )}`,
      {
        signal: controller.signal,
        headers: { "User-Agent": "FasalGuardBihar/1.0 (https://fasal-triage-bihar.vercel.app)" },
      }
    );
    clearTimeout(t);
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      title?: string;
      thumbnail?: { source?: string };
    };
    if (data.thumbnail?.source) {
      return {
        url: data.thumbnail.source,
        caption: data.title || title,
        source: "Wikipedia",
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchCommonsImages(query: string): Promise<SampleImage[]> {
  if (!query || query.length < 3) return [];
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 2400);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      query
    )}&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=480&format=json`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "FasalGuardBihar/1.0 (https://fasal-triage-bihar.vercel.app)" },
    });
    clearTimeout(t);
    if (!resp.ok) return [];
    const data = (await resp.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{ mime?: string; thumburl?: string; url?: string }>;
          }
        >;
      };
    };
    const results: SampleImage[] = [];
    for (const page of Object.values(data.query?.pages || {})) {
      const title = (page.title || "").replace(/^File:/, "").replace(/\.[^.]+$/, "");
      const lower = title.toLowerCase();
      const info = page.imageinfo?.[0];
      if (!info?.mime?.startsWith("image/") || info.mime.includes("svg") || info.mime.includes("tiff")) {
        continue;
      }
      if (
        lower.includes("diagram") ||
        lower.includes("map") ||
        lower.includes("chart") ||
        lower.includes("logo") ||
        lower.includes("bento")
      ) {
        continue;
      }
      const imgUrl = info.thumburl || info.url;
      if (imgUrl) {
        results.push({
          url: imgUrl,
          caption: title.replace(/_/g, " "),
          source: "Wikimedia Commons",
        });
      }
      if (results.length >= 3) break;
    }
    return results;
  } catch {
    return [];
  }
}

async function fetchOpenverseImages(query: string): Promise<SampleImage[]> {
  if (!query || query.length < 3) return [];
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 2400);
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
      query
    )}&page_size=5`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "FasalGuardBihar/1.0" },
    });
    clearTimeout(t);
    if (!resp.ok) return [];
    const data = (await resp.json()) as {
      results?: Array<{ title?: string; thumbnail?: string; url?: string }>;
    };
    const out: SampleImage[] = [];
    for (const item of data.results || []) {
      const imgUrl = item.thumbnail || item.url;
      const caption = item.title || query;
      const low = caption.toLowerCase();
      if (!imgUrl || low.includes("diagram") || low.includes("chart")) continue;
      out.push({ url: imgUrl, caption, source: "Openverse" });
      if (out.length >= 2) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchReferenceImages(
  diseaseName: string,
  scientificName: string
): Promise<SampleImage[]> {
  const cleanSci = (scientificName || "").split("/")[0].replace(/\(.*?\)/g, "").trim();
  const cleanName = (diseaseName || "").replace(/\(.*?\)/g, "").trim();

  const tasks: Array<Promise<SampleImage | SampleImage[] | null>> = [];
  if (cleanSci && !cleanSci.toLowerCase().includes("abiotic") && !cleanSci.toLowerCase().includes("healthy")) {
    tasks.push(fetchWikiSummaryImage(cleanSci));
    tasks.push(fetchCommonsImages(cleanSci));
  }
  if (cleanName) {
    tasks.push(fetchWikiSummaryImage(cleanName));
    tasks.push(fetchCommonsImages(cleanName));
    tasks.push(fetchOpenverseImages(cleanName));
  }

  const settled = await Promise.all(tasks);
  const seen = new Set<string>();
  const collected: SampleImage[] = [];
  for (const item of settled) {
    if (!item) continue;
    const arr = Array.isArray(item) ? item : [item];
    for (const img of arr) {
      if (!seen.has(img.url)) {
        seen.add(img.url);
        collected.push(img);
      }
      if (collected.length >= 3) return collected;
    }
  }
  return collected;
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
      const parsed = JSON.parse(rawText) as {
        matchedConditionId?: string;
        customCondition?: { name?: string; scientificName?: string };
      };

      let sampleImages: SampleImage[] = [];
      const matchedId = parsed.matchedConditionId;
      if (matchedId === "custom" && parsed.customCondition?.name) {
        sampleImages = await fetchReferenceImages(
          parsed.customCondition.name,
          parsed.customCondition.scientificName || ""
        );
      } else if (matchedId) {
        const ref = candidates.find((c) => c.id === matchedId);
        if (ref) {
          sampleImages = await fetchReferenceImages(ref.name, "");
        }
      }

      res.status(200).json({ ok: true, modelUsed: model, result: parsed, sampleImages });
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
