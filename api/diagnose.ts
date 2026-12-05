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

  const systemInstruction = `You are an expert Bihar agricultural plant pathologist & entomologist aligned with ICAR and Bihar Agricultural University (BAU, Sabour) recommendations.
Your goal is to help a smallholder farmer in Bihar avoid misdiagnosis and unnecessary pesticide spraying.
Be concise, clear, and practical in plain English.
Always distinguish carefully between Fungal, Bacterial, Insect Pest, and Nutrient Deficiency (for instance, do not confuse Paddy Bacterial Leaf Blight or Zinc Khaira with a fungal blast).`;

  const promptText = `Analyze this Bihar field report and return ONLY valid JSON matching the schema below.

Field Context:
- Crop: ${crop}
- District / Zone: ${district}, ${regionName}
- Farmer-selected symptom chips: ${symptoms.length ? symptoms.join("; ") : "None selected"}
- Weather / Field factors: ${weather.length ? weather.join("; ") : "None specified"}
- Farmer notes: ${notes || "None"}

Candidate verified Bihar conditions for ${crop}:
${candidates.map((c) => `- id: "${c.id}" | ${c.name} (${c.category}, local: ${c.localHint})`).join("\n")}

Return JSON with this exact shape:
{
  "matchedConditionId": "one exact id from the candidate list above that best fits the photo/symptoms",
  "confidence": "High" | "Medium" | "Needs Field Check",
  "confidenceScore": number between 45 and 98,
  "reasoning": "2-3 concise English sentences explaining what you see in the photo/symptoms and why it matches this condition in Bihar",
  "differentialNote": "1-2 sentences warning what lookalike NOT to confuse this with (e.g., bacterial vs fungal vs nutrient)",
  "customAdvice": ["2-3 short, practical next steps specific to the farmer's note, weather, and district"],
  "alternatives": [
    {
      "name": "Secondary possibility name",
      "category": "fungal" | "bacterial" | "insect" | "nutrient" | "viral",
      "reason": "1 short sentence on how to rule it in or out in the field"
    }
  ]
}`;

  const parts: Array<Record<string, unknown>> = [{ text: promptText }];
  if (body.imageBase64 && body.imageBase64.length > 20) {
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: body.imageBase64,
      },
    });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      res.status(502).json({
        fallback: true,
        error: `Gemini API error (${response.status}): ${errText.slice(0, 200)}`,
      });
      return;
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText =
      payload.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText);

    res.status(200).json({ ok: true, result: parsed });
  } catch (err) {
    res.status(500).json({
      fallback: true,
      error: err instanceof Error ? err.message : "Failed to reach Gemini API",
    });
  }
}
