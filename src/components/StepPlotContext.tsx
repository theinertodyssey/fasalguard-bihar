import { useState } from "react";
import {
  ArrowRight,
  MapPin,
  Sprout,
  Ruler,
  Info,
  LocateFixed,
  Loader2,
} from "lucide-react";
import { BIHAR_REGIONS, findNearestBiharDistrict } from "../data/biharRegions";
import { CROPS } from "../data/cropKnowledge";
import { LandUnit, PlotContext } from "../types";
import { formatNum, plotToSqFt, SQFT_PER_ACRE } from "../utils/dosage";
import { BiharZoneMap } from "./BiharZoneMap";

interface StepPlotContextProps {
  plot: PlotContext;
  onChange: (next: PlotContext) => void;
  onDetectedCoords?: (coords: [number, number], district: string) => void;
  onNext: () => void;
}

export function StepPlotContext({
  plot,
  onChange,
  onDetectedCoords,
  onNext,
}: StepPlotContextProps) {
  const [locating, setLocating] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const activeRegion =
    BIHAR_REGIONS.find((r) => r.id === plot.regionId) || BIHAR_REGIONS[0];

  const sqFt = plotToSqFt(plot);
  const acres = sqFt / SQFT_PER_ACRE;
  const decimals = sqFt / 435.6;
  const acreFillPct = Math.min(100, Math.max(6, Math.round(acres * 100)));

  const handleRegionChange = (regionId: string) => {
    const region =
      BIHAR_REGIONS.find((r) => r.id === regionId) || BIHAR_REGIONS[0];
    onChange({
      ...plot,
      regionId: region.id,
      district: region.districts[0],
      kathaSqFt: region.defaultKathaSqFt,
    });
  };

  const handleAutoDetectLocation = () => {
    if (!("geolocation" in navigator)) {
      setGeoStatus("GPS is not supported on this browser. Please select your district below.");
      return;
    }
    setLocating(true);
    setGeoStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const match = findNearestBiharDistrict(latitude, longitude);
        onChange({
          ...plot,
          regionId: match.region.id,
          district: match.district,
          kathaSqFt: match.region.defaultKathaSqFt,
        });
        onDetectedCoords?.([latitude, longitude], match.district);
        setGeoStatus(
          `Detected nearest Bihar district: ${match.district} (${match.region.shortName}, ~${match.distanceKm} km from center).`
        );
        setLocating(false);
      },
      (err) => {
        setGeoStatus(
          err.code === 1
            ? "Location permission denied — pick your district on the map or dropdown."
            : "Could not lock GPS signal — please choose your Bihar district manually."
        );
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  };

  return (
    <div className="space-y-4">
      {/* Crop Picker */}
      <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Sprout className="h-4 w-4 text-emerald-700" />
          <h2 className="text-sm font-bold text-slate-900">
            Select Affected Crop
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {CROPS.map((crop) => {
            const selected = plot.crop === crop.id;
            return (
              <button
                key={crop.id}
                type="button"
                onClick={() => onChange({ ...plot, crop: crop.id })}
                className={`flex flex-col items-start overflow-hidden rounded-xl border text-left transition ${
                  selected
                    ? "border-emerald-700 bg-emerald-50/90 ring-2 ring-emerald-700/20"
                    : "border-stone-200 bg-stone-50/60 hover:border-emerald-300"
                }`}
              >
                <div className="relative h-24 w-full overflow-hidden bg-stone-200">
                  <img
                    src={crop.imageUrl}
                    alt={`${crop.name} field`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute right-1.5 top-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                    {crop.season}
                  </span>
                </div>
                <div className="w-full p-2.5">
                  <span className="block text-sm font-bold text-slate-900">
                    {crop.name}
                  </span>
                  <span className="mt-0.5 block text-xs font-medium text-emerald-800">
                    Local: {crop.localName}
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-slate-600">
                    {crop.tagline}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bihar District, GPS Auto-Detect & 4-Zone Map */}
      <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">
              Bihar Region &amp; District
            </h2>
          </div>

          <button
            type="button"
            onClick={handleAutoDetectLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-900 ring-1 ring-emerald-300 transition hover:bg-emerald-100 disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5 text-emerald-700" />
            )}
            {locating ? "Detecting..." : "Auto-Detect Location"}
          </button>
        </div>

        {geoStatus && (
          <div className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-950 ring-1 ring-emerald-200">
            {geoStatus}
          </div>
        )}

        <div className="space-y-3">
          <BiharZoneMap
            selectedRegionId={plot.regionId}
            selectedDistrict={plot.district}
            onSelectRegion={handleRegionChange}
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Agro-Climatic Zone
            </label>
            <select
              value={plot.regionId}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              {BIHAR_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                District
              </label>
              <select
                value={plot.district}
                onChange={(e) =>
                  onChange({ ...plot, district: e.target.value })
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-700 focus:outline-none"
              >
                {activeRegion.districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Local 1 Katha = (sq ft)
              </label>
              <input
                type="number"
                min={500}
                max={3500}
                step="0.25"
                value={plot.kathaSqFt}
                onChange={(e) =>
                  onChange({
                    ...plot,
                    kathaSqFt: Math.max(500, Number(e.target.value) || 1361.25),
                  })
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-amber-50/90 p-2.5 text-xs text-amber-950 ring-1 ring-amber-200">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <div>
              <p className="font-medium">{activeRegion.kathaNote}</p>
              <p className="mt-0.5 text-[11px] text-amber-800">
                Regional risk: {activeRegion.climateRisk}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Plot Size & Visual Field Area Graphic */}
      <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Ruler className="h-4 w-4 text-emerald-700" />
          <h2 className="text-sm font-bold text-slate-900">
            Plot Area &amp; Sprayer Tank Size
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Plot Area
            </label>
            <input
              type="number"
              min={0.1}
              step="0.5"
              value={plot.landSize}
              onChange={(e) =>
                onChange({
                  ...plot,
                  landSize: Math.max(0.1, Number(e.target.value) || 1),
                })
              }
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-base font-bold text-slate-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Land Unit
            </label>
            <select
              value={plot.landUnit}
              onChange={(e) =>
                onChange({ ...plot, landUnit: e.target.value as LandUnit })
              }
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none"
            >
              <option value="katha">Katha</option>
              <option value="bigha">Bigha (20 Katha)</option>
              <option value="decimal">Decimal (Universal)</option>
              <option value="acre">Acre</option>
            </select>
          </div>
        </div>

        {/* Visual Plot Size & Acre Comparison Graphic */}
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-950">
            <span className="font-bold">Visual Plot Scale vs 1 Acre</span>
            <span className="font-bold">
              {Math.round(sqFt).toLocaleString()} sq ft · {formatNum(decimals, 1)}{" "}
              Dec · {formatNum(acres, 3)} Ac
            </span>
          </div>

          <div className="mt-2 flex items-center gap-3">
            {/* Field grid graphic */}
            <svg
              width="58"
              height="42"
              viewBox="0 0 58 42"
              className="shrink-0"
              aria-label="Field plot visual"
            >
              <rect
                x="2"
                y="2"
                width="54"
                height="38"
                rx="4"
                fill="#DCFCE7"
                stroke="#15803D"
                strokeWidth="2"
              />
              <line x1="20" y1="2" x2="20" y2="40" stroke="#86EFAC" strokeWidth="1.5" />
              <line x1="38" y1="2" x2="38" y2="40" stroke="#86EFAC" strokeWidth="1.5" />
              <line x1="2" y1="15" x2="56" y2="15" stroke="#86EFAC" strokeWidth="1.5" />
              <line x1="2" y1="28" x2="56" y2="28" stroke="#86EFAC" strokeWidth="1.5" />
              <rect
                x="3"
                y="3"
                width={Math.max(10, Math.round((acreFillPct / 100) * 52))}
                height="36"
                rx="3"
                fill="#16A34A"
                fillOpacity="0.45"
              />
            </svg>

            <div className="min-w-0 flex-1">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-emerald-200">
                <div
                  className="h-full rounded-full bg-[#15803D] transition-all"
                  style={{ width: `${acreFillPct}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-emerald-900">
                Your plot is{" "}
                <strong>{formatNum(acres * 100, 1)}% of 1 standard Acre</strong>{" "}
                ({plot.landSize} {plot.landUnit} in {plot.district}).
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Knapsack Sprayer Tank Capacity (Liters)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[12, 15, 16, 20].map((liters) => (
              <button
                key={liters}
                type="button"
                onClick={() => onChange({ ...plot, tankSizeLiters: liters })}
                className={`rounded-xl border py-2 text-xs font-bold transition ${
                  plot.tankSizeLiters === liters
                    ? "border-emerald-700 bg-emerald-700 text-white"
                    : "border-stone-200 bg-stone-50 text-slate-700 hover:border-emerald-400"
                }`}
              >
                {liters}L
              </button>
            ))}
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={onNext}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#12372A] px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-emerald-900 active:scale-[0.99]"
      >
        Continue to Symptoms &amp; Photo
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
