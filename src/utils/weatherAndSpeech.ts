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
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  onStart?: () => void,
  onEnd?: () => void
): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN";
  utterance.rate = 0.94;
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();
  const indianVoice =
    voices.find((v) => v.lang.toLowerCase().includes("en-in")) ||
    voices.find((v) => v.lang.toLowerCase().startsWith("en"));
  if (indianVoice) {
    utterance.voice = indianVoice;
  }

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utterance);
}
