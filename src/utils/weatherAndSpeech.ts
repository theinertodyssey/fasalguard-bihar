import { DISTRICT_COORDS } from "../data/biharRegions";

export interface LiveWeatherSummary {
  district: string;
  tempC: number;
  humidity: number;
  rainMm: number;
  conditionLabel: string;
  autoTags: string[];
}

export async function fetchLiveBiharWeather(
  district: string,
  coordsOverride?: [number, number]
): Promise<LiveWeatherSummary> {
  const [lat, lng] =
    coordsOverride || DISTRICT_COORDS[district] || [25.5941, 85.1376];

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code&daily=precipitation_sum&forecast_days=2&timezone=Asia%2FKolkata`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const resp = await fetch(url, { signal: controller.signal });
    if (!resp.ok) {
      throw new Error(`Weather API ${resp.status}`);
    }
    const data = (await resp.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        weather_code?: number;
      };
      daily?: {
        precipitation_sum?: number[];
      };
    };

    const tempC = Math.round(data.current?.temperature_2m ?? 24);
    const humidity = Math.round(data.current?.relative_humidity_2m ?? 65);
    const rainNow = Number(data.current?.precipitation ?? 0);
    const rainDaily = Number(data.daily?.precipitation_sum?.[0] ?? 0);
    const rainMm = Math.round((rainNow + rainDaily) * 10) / 10;
    const code = Number(data.current?.weather_code ?? 0);

    const autoTags: string[] = [];
    const isFogCode = code === 45 || code === 48;
    const isCloudyRainCode = code >= 51 || code === 3;

    if (isFogCode || (humidity >= 75 && tempC <= 22)) {
      autoTags.push("Morning fog / high dew");
    }
    if (rainMm >= 5 || code >= 61) {
      autoTags.push("Standing water / flood");
    }
    if (humidity >= 72 || isCloudyRainCode) {
      autoTags.push("Cloudy & humid for 3+ days");
    }
    if (tempC >= 32 && humidity < 45) {
      autoTags.push("Hot & dry spell");
    }

    const conditionLabel = isFogCode
      ? "Fog / Mist"
      : rainMm >= 2 || code >= 51
      ? "Rain / Wet"
      : humidity >= 75
      ? "Humid / Dew Risk"
      : tempC >= 32
      ? "Hot & Dry"
      : "Clear / Mild";

    return {
      district,
      tempC,
      humidity,
      rainMm,
      conditionLabel,
      autoTags,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    ("AudioContext" in window ||
      "webkitAudioContext" in window ||
      "Audio" in window ||
      "speechSynthesis" in window)
  );
}

let sharedAudioCtx: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let activeAbort: AbortController | null = null;
let userCancelled = false;
const wavBufferCache = new Map<string, ArrayBuffer>();

function getOrUnlockAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

export function stopSpeaking(): void {
  userCancelled = true;
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  if (activeSource) {
    try {
      activeSource.stop();
      activeSource.disconnect();
    } catch {
      // ignore if already stopped
    }
    activeSource = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function pickBestBrowserVoice(): SpeechSynthesisVoice | undefined {
  if (!("speechSynthesis" in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return undefined;

  const priorityTerms = [
    "natural",
    "neural",
    "google",
    "neerja",
    "rishi",
    "samantha",
    "en-in",
  ];

  const scored = voices
    .filter((v) => v.lang.toLowerCase().startsWith("en"))
    .map((v) => {
      const low = `${v.name} ${v.lang}`.toLowerCase();
      let score = 0;
      priorityTerms.forEach((term, idx) => {
        if (low.includes(term)) score += (priorityTerms.length - idx) * 10;
      });
      if (low.includes("espeak")) score -= 50;
      return { voice: v, score };
    });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.voice;
}

function fallbackBrowserSpeak(
  text: string,
  onStart?: () => void,
  onEnd?: () => void
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN";
  utterance.rate = 0.96;
  utterance.pitch = 1.02;
  const voice = pickBestBrowserVoice();
  if (voice) utterance.voice = voice;

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}

function splitIntoTtsChunks(text: string, maxLen = 280): string[] {
  const sentences = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/);

  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    if ((current + " " + s).trim().length <= maxLen) {
      current = (current + " " + s).trim();
    } else {
      if (current) chunks.push(current);
      current = s.slice(0, maxLen);
    }
  }
  if (current) chunks.push(current);
  return chunks.length ? chunks : [text.slice(0, maxLen)];
}

async function fetchWavChunk(
  chunk: string,
  signal: AbortSignal
): Promise<ArrayBuffer> {
  const cached = wavBufferCache.get(chunk);
  if (cached) return cached.slice(0);

  const resp = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({ text: chunk, voiceName: "Kore" }),
  });

  if (!resp.ok) {
    throw new Error(`TTS HTTP ${resp.status}`);
  }
  const buf = await resp.arrayBuffer();
  wavBufferCache.set(chunk, buf.slice(0));
  return buf;
}

function playDecodedBuffer(
  ctx: AudioContext,
  audioBuf: AudioBuffer
): Promise<void> {
  return new Promise((resolve) => {
    const src = ctx.createBufferSource();
    src.buffer = audioBuf;
    src.connect(ctx.destination);
    activeSource = src;
    src.onended = () => {
      if (activeSource === src) activeSource = null;
      resolve();
    };
    src.start(0);
  });
}

/**
 * Unlocks Web Audio synchronously inside user click, fetches compact 12 kHz
 * neural WAV chunks from /api/tts (Gemini TTS), and falls back cleanly to
 * browser SpeechSynthesis if offline or unreachable.
 */
export async function speakText(
  text: string,
  options?: {
    preferNeural?: boolean;
    onLoading?: () => void;
    onStart?: () => void;
    onEnd?: () => void;
  }
): Promise<void> {
  stopSpeaking();
  userCancelled = false;

  // Must unlock AudioContext synchronously during user gesture!
  const audioCtx = getOrUnlockAudioContext();
  const preferNeural = options?.preferNeural ?? true;

  if (
    preferNeural &&
    audioCtx &&
    typeof navigator !== "undefined" &&
    navigator.onLine
  ) {
    const chunks = splitIntoTtsChunks(text, 280);
    const controller = new AbortController();
    activeAbort = controller;
    const timer = setTimeout(() => controller.abort(), 16000);

    try {
      options?.onLoading?.();
      // Start fetching all chunks in parallel for gapless playback
      const chunkPromises = chunks.map((c) =>
        fetchWavChunk(c, controller.signal)
      );

      let started = false;
      for (const promise of chunkPromises) {
        if (userCancelled) break;
        const rawWav = await promise;
        if (userCancelled) break;

        if (audioCtx.state === "suspended") {
          await audioCtx.resume();
        }
        const decoded = await audioCtx.decodeAudioData(rawWav.slice(0));
        if (userCancelled) break;

        if (!started) {
          started = true;
          options?.onStart?.();
        }
        await playDecodedBuffer(audioCtx, decoded);
      }

      clearTimeout(timer);
      activeAbort = null;
      options?.onEnd?.();
      return;
    } catch {
      clearTimeout(timer);
      activeAbort = null;
      if (userCancelled) {
        options?.onEnd?.();
        return;
      }
      // Fall through to local browser speechSynthesis
    }
  }

  fallbackBrowserSpeak(text, options?.onStart, options?.onEnd);
}
