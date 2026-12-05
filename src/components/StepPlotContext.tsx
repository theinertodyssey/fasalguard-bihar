import { ArrowRight, MapPin, Sprout, Ruler, Info } from "lucide-react";
import { BIHAR_REGIONS } from "../data/biharRegions";
import { CROPS } from "../data/cropKnowledge";
import { LandUnit, PlotContext } from "../types";
import { formatNum, plotToSqFt, SQFT_PER_ACRE } from "../utils/dosage";

interface StepPlotContextProps {
  plot: PlotContext;
  onChange: (next: PlotContext) => void;
  onNext: () => void;
}

export function StepPlotContext({
  plot,
  onChange,
  onNext,
}: StepPlotContextProps) {
  const activeRegion =
    BIHAR_REGIONS.find((r) => r.id === plot.regionId) || BIHAR_REGIONS[0];

  const sqFt = plotToSqFt(plot);
  const acres = sqFt / SQFT_PER_ACRE;
  const decimals = sqFt / 435.6;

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

      {/* Bihar District & Local Katha Scale */}
      <section className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-emerald-700" />
          <h2 className="text-sm font-bold text-slate-900">
            Bihar Region &amp; District
          </h2>
        </div>

        <div className="space-y-3">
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

      {/* Plot Size & Sprayer Tank */}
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

        <div className="mt-2.5 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
          <span>Converted Area:</span>
          <span className="font-bold">
            {Math.round(sqFt).toLocaleString()} sq ft · {formatNum(decimals, 1)}{" "}
            Decimals · {formatNum(acres, 3)} Acres
          </span>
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
