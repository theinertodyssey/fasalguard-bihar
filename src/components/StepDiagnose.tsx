import { useEffect, useState } from "react";
import {
  Camera,
  Sparkles,
  WifiOff,
  CloudRain,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Trash2,
  Clock,
  CloudFog,
  Waves,
  Sun,
  Sprout,
  RefreshCw,
  Volume2,
  VolumeX,
  Thermometer,
  Droplets,
} from "lucide-react";
import { WEATHER_TAGS } from "../data/biharRegions";
import { CROPS, SYMPTOM_OPTIONS, getSymptomImageUrl } from "../data/cropKnowledge";
import { PlotContext } from "../types";
import { CompressedImage, compressCropPhoto } from "../utils/imageCompress";
import {
  LiveWeatherSummary,
  fetchLiveBiharWeather,
  isSpeechSupported,
  speakText,
  stopSpeaking,
} from "../utils/weatherAndSpeech";

interface StepDiagnoseProps {
  plot: PlotContext;
  detectedCoords?: [number, number];
  selectedSymptoms: string[];
  onToggleSymptom: (id: string) => void;
  weatherTags: string[];
  onToggleWeather: (tag: string) => void;
  onApplyAutoWeather: (tags: string[]) => void;
  notes: string;
  onChangeNotes: (val: string) => void;
  photo: CompressedImage | null;
  onChangePhoto: (img: CompressedImage | null) => void;
  effectiveOnline: boolean;
  isSubmitting: boolean;
  onBack: () => void;
  onRunDiagnosis: (queuePhotoIfOffline: boolean) => void;
}

const SAMPLE_PROMPTS: Record<PlotContext["crop"], string> = {
  paddy:
    "Leaves showing yellow-white wavy streaks from the tip after recent heavy rain and urea application.",
  maize:
    "Young 25-day maize whorl has ragged holes and wet sawdust-like frass inside the central funnel.",
  wheat:
    "Dark brown oval spots merging on lower leaves during warm humid mornings; no orange powder when rubbed.",
  potato:
    "Dense morning fog for 3 days; dark water-soaked patches appeared on leaf tips with white mold underneath.",
};

function WeatherIcon({ tag }: { tag: string }) {
  const lower = tag.toLowerCase();
  if (lower.includes("fog")) return <CloudFog className="h-3.5 w-3.5 text-sky-700" />;
  if (lower.includes("water")) return <Waves className="h-3.5 w-3.5 text-blue-700" />;
  if (lower.includes("hot")) return <Sun className="h-3.5 w-3.5 text-amber-600" />;
  if (lower.includes("urea")) return <Sprout className="h-3.5 w-3.5 text-emerald-700" />;
  return <CloudRain className="h-3.5 w-3.5 text-indigo-700" />;
}

export function StepDiagnose({
  plot,
  detectedCoords,
  selectedSymptoms,
  onToggleSymptom,
  weatherTags,
  onToggleWeather,
  onApplyAutoWeather,
  notes,
  onChangeNotes,
  photo,
  onChangePhoto,
  effectiveOnline,
  isSubmitting,
  onBack,
  onRunDiagnosis,
}: StepDiagnoseProps) {
  const [compressing, setCompressing] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherSummary | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechLoadingId, setSpeechLoadingId] = useState<string | null>(null);

  const cropMeta = CROPS.find((c) => c.id === plot.crop);
  const cropSymptoms = SYMPTOM_OPTIONS.filter((s) => s.crop === plot.crop);

  const handleAutoDetectWeather = async () => {
    if (!effectiveOnline) {
      setWeatherError("Weather auto-detect needs signal — tap manual weather chips below.");
      return;
    }
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const summary = await fetchLiveBiharWeather(plot.district, detectedCoords);
      setLiveWeather(summary);
      if (summary.autoTags.length > 0) {
        onApplyAutoWeather(summary.autoTags);
      }
    } catch {
      setWeatherError("Could not reach weather service — select weather manually.");
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    if (effectiveOnline && !liveWeather) {
      handleAutoDetectWeather();
    }
    return () => {
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plot.district, effectiveOnline]);

  const handleSpeak = (id: string, text: string) => {
    if (speakingId === id || speechLoadingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      setSpeechLoadingId(null);
      return;
    }
    void speakText(text, {
      preferNeural: effectiveOnline,
      onLoading: () => setSpeechLoadingId(id),
      onStart: () => {
        setSpeechLoadingId(null);
        setSpeakingId(id);
      },
      onEnd: () => {
        setSpeechLoadingId(null);
        setSpeakingId(null);
      },
    });
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setCompressing(true);
    try {
      const compressed = await compressCropPhoto(file);
      onChangePhoto(compressed);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : "Could not process photo."
      );
    } finally {
      setCompressing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Context Pill */}
      <div className="flex items-center justify-between rounded-xl bg-emerald-900/5 px-3 py-2 text-xs text-slate-700">
        <span>
          Checking <strong>{cropMeta?.name}</strong> in{" "}
          <strong>{plot.district}</strong> ({plot.landSize} {plot.landUnit})
        </span>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
        >
          <ArrowLeft className="h-3 w-3" /> Edit
        </button>
      </div>

      {/* Symptom Triage Chips (Works 100% Offline) */}
      <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            What do you see on the {cropMeta?.localName}?
          </h2>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
            Works Offline
          </span>
        </div>
        <p className="mb-3 text-xs text-slate-600">
          Tap the matching field symptoms below (no internet required).
        </p>

        <div className="space-y-2.5">
          {cropSymptoms.map((sym) => {
            const active = selectedSymptoms.includes(sym.id);
            const imgUrl = getSymptomImageUrl(sym.id);
            const isSpeaking = speakingId === sym.id;
            const isSpeechLoading = speechLoadingId === sym.id;
            return (
              <div
                key={sym.id}
                className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 transition ${
                  active
                    ? "border-emerald-700 bg-emerald-50/90 ring-2 ring-emerald-700/20"
                    : "border-stone-200 bg-stone-50/50 hover:border-emerald-300"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleSymptom(sym.id)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                >
                  {imgUrl && (
                    <img
                      src={imgUrl}
                      alt={sym.label}
                      loading="lazy"
                      className="h-16 w-16 shrink-0 rounded-lg border border-stone-200 bg-stone-100 object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 ring-1 ring-stone-200">
                          {sym.part}
                        </span>
                        <span className="text-sm font-semibold leading-snug text-slate-900">
                          {sym.label}
                        </span>
                      </div>
                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? "border-emerald-700 bg-emerald-700 text-white"
                            : "border-stone-300 bg-white"
                        }`}
                      >
                        {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                      </div>
                    </div>
                    <p className="mt-1 text-xs leading-snug text-slate-600">
                      {sym.detail}
                    </p>
                  </div>
                </button>

                {isSpeechSupported() && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSpeak(sym.id, `${sym.part}: ${sym.label}. ${sym.detail}`)
                    }
                    className={`mt-0.5 shrink-0 rounded-lg p-1.5 transition ${
                      isSpeaking
                        ? "bg-amber-200 text-amber-950"
                        : "bg-white text-slate-500 ring-1 ring-stone-200 hover:text-emerald-800"
                    }`}
                    title="Read symptom aloud"
                    aria-label="Read symptom aloud"
                  >
                    {isSpeechLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-700" />
                    ) : isSpeaking ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Auto-Detected Weather & Field Triggers */}
      <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CloudRain className="h-4 w-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">
              Field Weather &amp; Trigger Conditions
            </h2>
          </div>

          <button
            type="button"
            onClick={handleAutoDetectWeather}
            disabled={weatherLoading}
            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-900 ring-1 ring-sky-200 hover:bg-sky-100 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3 w-3 ${weatherLoading ? "animate-spin" : ""}`}
            />
            {weatherLoading ? "Checking..." : "Auto-Detect Weather"}
          </button>
        </div>

        {/* Live Weather Visual Banner */}
        {liveWeather && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-gradient-to-r from-sky-50 to-emerald-50 px-3 py-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-bold text-slate-900">
                {liveWeather.district}: {liveWeather.conditionLabel}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-700">
                <Thermometer className="h-3.5 w-3.5 text-amber-600" />
                {liveWeather.tempC}°C
              </span>
              <span className="inline-flex items-center gap-1 text-slate-700">
                <Droplets className="h-3.5 w-3.5 text-sky-600" />
                {liveWeather.humidity}% RH
              </span>
            </div>
            {liveWeather.autoTags.length > 0 && (
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-sky-900 ring-1 ring-sky-200">
                Auto-matched {liveWeather.autoTags.length} trigger(s)
              </span>
            )}
          </div>
        )}

        {weatherError && (
          <p className="mb-2 text-[11px] font-medium text-amber-800">
            {weatherError}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {WEATHER_TAGS.map((tag) => {
            const active = weatherTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onToggleWeather(tag)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-amber-600 bg-amber-100 text-amber-950 ring-1 ring-amber-400"
                    : "border-stone-200 bg-stone-50 text-slate-700 hover:border-amber-400"
                }`}
              >
                <WeatherIcon tag={tag} />
                {tag}
              </button>
            );
          })}
        </div>
      </section>

      {/* Optional Photo + Notes (2G Compressed) */}
      <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">
              Leaf / Crop Photo (Optional)
            </h2>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Auto-shrunk &lt;95 KB
          </span>
        </div>

        {!photo ? (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-4 text-center transition hover:border-emerald-600 hover:bg-emerald-50/40">
            {compressing ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                <Loader2 className="h-4 w-4 animate-spin" />
                Compressing photo for low-bandwidth upload...
              </div>
            ) : (
              <>
                <Camera className="mb-1.5 h-6 w-6 text-emerald-700" />
                <span className="text-xs font-bold text-slate-800">
                  Tap to take photo or choose from gallery
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">
                  Compressed client-side for patchy 2G/3G field networks
                </span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFilePick}
              className="hidden"
            />
          </label>
        ) : (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5">
            <img
              src={photo.dataUrl}
              alt="Compressed crop sample"
              className="h-16 w-16 rounded-lg object-cover ring-1 ring-emerald-300"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-emerald-950">
                Photo ready for Gemini Vision
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-800">
                Compressed from {photo.originalKB} KB &rarr;{" "}
                <strong>{photo.sizeKB} KB</strong> (saves ~
                {Math.max(
                  1,
                  Math.round(
                    ((photo.originalKB - photo.sizeKB) /
                      Math.max(1, photo.originalKB)) *
                      100
                  )
                )}
                % mobile data)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangePhoto(null)}
              className="rounded-lg p-2 text-rose-700 hover:bg-rose-100"
              title="Remove photo"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}

        {photoError && (
          <p className="mt-2 text-xs font-medium text-rose-700">{photoError}</p>
        )}

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">
              Additional Field Observation (Optional)
            </label>
            <button
              type="button"
              onClick={() => onChangeNotes(SAMPLE_PROMPTS[plot.crop])}
              className="text-[11px] font-semibold text-emerald-700 hover:underline"
            >
              Fill sample report
            </button>
          </div>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            placeholder="e.g., Spots started near field bund 3 days ago; neighbor says spray fungicide..."
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
          />
        </div>
      </section>

      {/* Action Buttons */}
      <div className="space-y-2">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => onRunDiagnosis(false)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#12372A] px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-emerald-900 disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing Crop &amp; Calculating Katha Plan...
            </>
          ) : effectiveOnline ? (
            <>
              <Sparkles className="h-4 w-4 text-amber-300" />
              Diagnose with Gemini AI + Katha Plan
            </>
          ) : (
            <>
              <WifiOff className="h-4 w-4 text-amber-300" />
              Run Instant Offline Triage (0 kbps)
            </>
          )}
        </button>

        {!effectiveOnline && photo && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onRunDiagnosis(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
          >
            <Clock className="h-3.5 w-3.5" />
            Run Offline Triage Now + Queue Photo for AI Sync Later
          </button>
        )}
      </div>
    </div>
  );
}
