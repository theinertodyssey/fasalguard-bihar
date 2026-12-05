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
    ("Audio" in window || "speechSynthesis" in window)
  );
}

let activeAudio: HTMLAudioElement | null = null;
let activeAbort: AbortController | null = null;
const audioCache = new Map<string, string>();

export function stopSpeaking(): void {
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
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

/**
 * Plays natural neural speech via /api/tts (Gemini TTS) when online,
 * and falls back cleanly to smart-ranked browser SpeechSynthesis offline.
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
  const preferNeural = options?.preferNeural ?? true;

  if (preferNeural && typeof navigator !== "undefined" && navigator.onLine) {
    try {
      const cachedUrl = audioCache.get(text);
      let audioUrl = cachedUrl;

      if (!audioUrl) {
        options?.onLoading?.();
        const controller = new AbortController();
        activeAbort = controller;
        const timer = setTimeout(() => controller.abort(), 9000);

        const resp = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ text, voiceName: "Kore" }),
        });
        clearTimeout(timer);
        activeAbort = null;

        if (!resp.ok) {
          throw new Error(`TTS HTTP ${resp.status}`);
        }
        const blob = await resp.blob();
        audioUrl = URL.createObjectURL(blob);
        audioCache.set(text, audioUrl);
      }

      const audio = new Audio(audioUrl);
      activeAudio = audio;
      audio.onplay = () => options?.onStart?.();
      audio.onended = () => {
        activeAudio = null;
        options?.onEnd?.();
      };
      audio.onerror = () => {
        activeAudio = null;
        fallbackBrowserSpeak(text, options?.onStart, options?.onEnd);
      };
      await audio.play();
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        options?.onEnd?.();
        return;
      }
      // Fall back smoothly to local browser TTS
    }
  }

  fallbackBrowserSpeak(text, options?.onStart, options?.onEnd);
}
