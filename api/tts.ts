interface ApiRequest {
  method?: string;
  body?: {
    text?: string;
    voiceName?: string;
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  send: (body: Buffer) => void;
}

function downsample24kTo12k(pcm24k: Buffer): Buffer {
  const sampleCount = Math.floor(pcm24k.length / 2);
  const outSamples = Math.floor(sampleCount / 2);
  const out = Buffer.alloc(outSamples * 2);
  for (let i = 0; i < outSamples; i++) {
    const s0 = pcm24k.readInt16LE(i * 4);
    const s1 = pcm24k.readInt16LE(i * 4 + 2);
    out.writeInt16LE(Math.round((s0 + s1) / 2), i * 2);
  }
  return out;
}

function pcmToWavBuffer(
  pcm: Buffer,
  sampleRate = 12000,
  channels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);

  return Buffer.concat([header, pcm]);
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "GEMINI_API_KEY not configured" });
    return;
  }

  const text = (req.body?.text || "").toString().trim().slice(0, 420);
  if (!text) {
    res.status(400).json({ error: "Missing text" });
    return;
  }

  const voiceName = req.body?.voiceName || "Kore";
  const models = [
    "gemini-3.8-flash-tts",
    "gemini-2.5-flash-preview-tts",
    "gemini-3.8-flash-lite-tts",
  ];
  let lastError = "TTS synthesis failed";

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 14000);
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text }],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
      });
      clearTimeout(timer);

      if (!resp.ok) {
        const errBody = await resp.text();
        lastError = `${model} (${resp.status}): ${errBody.slice(0, 140)}`;
        continue;
      }

      const payload = (await resp.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { mimeType?: string; data?: string };
            }>;
          };
        }>;
      };

      const inline = payload.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inline?.data) {
        lastError = `${model}: empty audio payload`;
        continue;
      }

      const rawBuf = Buffer.from(inline.data, "base64");
      const mime = (inline.mimeType || "").toLowerCase();
      const isAlreadyWav =
        mime.includes("wav") || rawBuf.subarray(0, 4).toString("ascii") === "RIFF";

      const wav = isAlreadyWav
        ? rawBuf
        : pcmToWavBuffer(downsample24kTo12k(rawBuf), 12000, 1, 16);

      res.setHeader("Content-Type", "audio/wav");
      res.status(200).send(wav);
      return;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "TTS request error";
    }
  }

  res.status(502).json({ error: lastError });
}
