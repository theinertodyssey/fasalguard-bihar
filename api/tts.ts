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

function pcmToWavBuffer(pcm: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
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

  const text = (req.body?.text || "").toString().trim().slice(0, 900);
  if (!text) {
    res.status(400).json({ error: "Missing text" });
    return;
  }

  const voiceName = req.body?.voiceName || "Kore";
  const models = ["gemini-2.5-flash-preview-tts", "gemini-3.8-flash-tts"];

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Speak clearly in a warm, calm, helpful Indian English agricultural advisor tone at a steady pace for a farmer: ${text}`,
                },
              ],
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

      if (!resp.ok) continue;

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
      if (!inline?.data) continue;

      const pcm = Buffer.from(inline.data, "base64");
      const wav = pcmToWavBuffer(pcm, 24000, 1, 16);

      res.setHeader("Content-Type", "audio/wav");
      res.status(200).send(wav);
      return;
    } catch {
      // try fallback model
    }
  }

  res.status(502).json({ error: "TTS synthesis failed" });
}
