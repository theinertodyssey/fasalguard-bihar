import { BIHAR_REGIONS } from "../data/biharRegions";

interface BiharZoneMapProps {
  selectedRegionId: string;
  selectedDistrict: string;
  onSelectRegion: (regionId: string) => void;
}

const CITY_MARKERS = [
  { name: "Bettiah", x: 64, y: 44, zone: "north-tirhut" },
  { name: "Muzaffarpur", x: 146, y: 102, zone: "north-tirhut" },
  { name: "Darbhanga", x: 224, y: 102, zone: "northeast-mithila-kosi" },
  { name: "Purnia", x: 354, y: 102, zone: "northeast-mithila-kosi" },
  { name: "Patna", x: 148, y: 138, zone: "central-patna" },
  { name: "Gaya", x: 126, y: 200, zone: "central-patna" },
  { name: "Bhagalpur", x: 318, y: 144, zone: "east-bhagalpur" },
];

export function BiharZoneMap({
  selectedRegionId,
  selectedDistrict,
  onSelectRegion,
}: BiharZoneMapProps) {
  const isSelected = (id: string) => selectedRegionId === id;

  const zoneColors: Record<
    string,
    { active: string; idle: string; badge: string }
  > = {
    "north-tirhut": {
      active: "#15803D",
      idle: "#DCEFE2",
      badge: "1 Katha ≈ 1,760 sq ft",
    },
    "northeast-mithila-kosi": {
      active: "#0F766E",
      idle: "#D8ECEA",
      badge: "1 Katha ≈ 1,815 sq ft",
    },
    "central-patna": {
      active: "#166534",
      idle: "#E6E4D4",
      badge: "1 Katha = 1,361.25 sq ft",
    },
    "east-bhagalpur": {
      active: "#B45309",
      idle: "#F3E6D3",
      badge: "1 Katha = 1,361.25 sq ft",
    },
  };

  const activeRegion =
    BIHAR_REGIONS.find((r) => r.id === selectedRegionId) || BIHAR_REGIONS[0];

  return (
    <div className="rounded-xl border border-stone-200 bg-[#FAF9F4] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div>
          <span className="font-bold text-slate-900">
            Bihar 4 Agro-Climatic Zones Map
          </span>
          <span className="ml-1.5 text-slate-500">(Tap a zone)</span>
        </div>
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900">
          {selectedDistrict} · {activeRegion.shortName.split("·")[0].trim()}
        </span>
      </div>

      <svg
        viewBox="0 0 430 238"
        className="w-full drop-shadow-sm"
        role="img"
        aria-label="Geographic map of Bihar divided into four agro-climatic zones with major rivers and cities"
      >
        <defs>
          <pattern
            id="gridBg"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="#E7E5D8"
              strokeWidth="0.6"
            />
          </pattern>
        </defs>

        <rect
          x="4"
          y="4"
          width="422"
          height="230"
          rx="12"
          fill="url(#gridBg)"
          stroke="#E5E2D4"
          strokeWidth="1"
        />

        {/* Zone I: North-West Alluvial Plains (Tirhut / Champaran / Saran) */}
        <g
          onClick={() => onSelectRegion("north-tirhut")}
          className="cursor-pointer transition-opacity hover:opacity-90"
        >
          <path
            d="M42,24 L74,20 L102,42 L156,42 L192,48 L194,118 L128,122 L72,116 L46,98 L56,64 L32,42 Z"
            fill={
              isSelected("north-tirhut")
                ? zoneColors["north-tirhut"].active
                : zoneColors["north-tirhut"].idle
            }
            stroke={isSelected("north-tirhut") ? "#052E16" : "#94A3B8"}
            strokeWidth={isSelected("north-tirhut") ? "2.5" : "1.2"}
            strokeLinejoin="round"
          />
          <text
            x="118"
            y="60"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill={isSelected("north-tirhut") ? "#FFFFFF" : "#0F172A"}
          >
            ZONE I · NW Plains
          </text>
          <text
            x="118"
            y="73"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={isSelected("north-tirhut") ? "#FEF08A" : "#475569"}
          >
            Gandak · Flood/Chaur Belt
          </text>
        </g>

        {/* Zone II: North-East Alluvial Plains (Mithila / Kosi / Purnia / Kishanganj) */}
        <g
          onClick={() => onSelectRegion("northeast-mithila-kosi")}
          className="cursor-pointer transition-opacity hover:opacity-90"
        >
          <path
            d="M192,48 L244,44 L318,44 L368,36 L396,52 L386,84 L366,118 L286,124 L194,118 Z"
            fill={
              isSelected("northeast-mithila-kosi")
                ? zoneColors["northeast-mithila-kosi"].active
                : zoneColors["northeast-mithila-kosi"].idle
            }
            stroke={
              isSelected("northeast-mithila-kosi") ? "#042F2E" : "#94A3B8"
            }
            strokeWidth={
              isSelected("northeast-mithila-kosi") ? "2.5" : "1.2"
            }
            strokeLinejoin="round"
          />
          <text
            x="284"
            y="62"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill={isSelected("northeast-mithila-kosi") ? "#FFFFFF" : "#0F172A"}
          >
            ZONE II · NE Kosi Belt
          </text>
          <text
            x="284"
            y="75"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={isSelected("northeast-mithila-kosi") ? "#CCFBF1" : "#475569"}
          >
            High Humidity · Rabi Maize
          </text>
        </g>

        {/* Zone IIIB: South-West & Central Alluvial Plains (Patna / Magadh / Shahabad) */}
        <g
          onClick={() => onSelectRegion("central-patna")}
          className="cursor-pointer transition-opacity hover:opacity-90"
        >
          <path
            d="M72,116 L128,122 L194,118 L220,124 L214,202 L166,214 L106,212 L52,204 L28,174 L48,144 Z"
            fill={
              isSelected("central-patna")
                ? zoneColors["central-patna"].active
                : zoneColors["central-patna"].idle
            }
            stroke={isSelected("central-patna") ? "#052E16" : "#94A3B8"}
            strokeWidth={isSelected("central-patna") ? "2.5" : "1.2"}
            strokeLinejoin="round"
          />
          <text
            x="128"
            y="160"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill={isSelected("central-patna") ? "#FFFFFF" : "#0F172A"}
          >
            ZONE IIIB · Central/SW
          </text>
          <text
            x="128"
            y="173"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={isSelected("central-patna") ? "#FEF08A" : "#475569"}
          >
            Sone Basin · Drought/Heat Risk
          </text>
        </g>

        {/* Zone IIIA: South-East Alluvial Plains (Bhagalpur / BAU Sabour / Munger / Banka) */}
        <g
          onClick={() => onSelectRegion("east-bhagalpur")}
          className="cursor-pointer transition-opacity hover:opacity-90"
        >
          <path
            d="M220,124 L286,124 L366,118 L372,148 L352,188 L302,202 L252,208 L214,202 Z"
            fill={
              isSelected("east-bhagalpur")
                ? zoneColors["east-bhagalpur"].active
                : zoneColors["east-bhagalpur"].idle
            }
            stroke={isSelected("east-bhagalpur") ? "#451A03" : "#94A3B8"}
            strokeWidth={isSelected("east-bhagalpur") ? "2.5" : "1.2"}
            strokeLinejoin="round"
          />
          <text
            x="292"
            y="172"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="800"
            fill={isSelected("east-bhagalpur") ? "#FFFFFF" : "#0F172A"}
          >
            ZONE IIIA · SE Plains
          </text>
          <text
            x="292"
            y="186"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill={isSelected("east-bhagalpur") ? "#FEF3C7" : "#475569"}
          >
            BAU Sabour · Diara Belt
          </text>
        </g>

        {/* Major Tributary Rivers (Gandak, Kosi, Sone) */}
        <path
          d="M54,32 Q96,78 134,120"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeDasharray="3 2"
        />
        <path
          d="M278,44 Q274,84 268,123"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.2"
          strokeDasharray="3 2"
        />
        <path
          d="M66,204 Q98,162 126,122"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.8"
          strokeDasharray="3 2"
        />

        {/* River Ganga Main Channel */}
        <path
          d="M56,116 Q130,126 210,120 T372,126"
          fill="none"
          stroke="#0284C7"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <rect
          x="182"
          y="112"
          width="62"
          height="14"
          rx="7"
          fill="#E0F2FE"
          stroke="#0284C7"
          strokeWidth="1"
        />
        <text
          x="213"
          y="122"
          textAnchor="middle"
          fontSize="8"
          fontWeight="800"
          fill="#0369A1"
        >
          River Ganga
        </text>

        {/* Key District / Hub City Pins */}
        {CITY_MARKERS.map((c) => {
          const active = c.name === selectedDistrict;
          return (
            <g key={c.name} className="pointer-events-none">
              <circle
                cx={c.x}
                cy={c.y}
                r={active ? 4.5 : 3}
                fill={active ? "#F59E0B" : "#0F172A"}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <text
                x={c.x}
                y={c.y - 6}
                textAnchor="middle"
                fontSize="8"
                fontWeight={active ? "800" : "700"}
                fill={isSelected(c.zone) ? "#FFFFFF" : "#1E293B"}
                stroke={isSelected(c.zone) ? "#0F172A" : "#FFFFFF"}
                strokeWidth="2.2"
                paintOrder="stroke"
              >
                {c.name}
              </text>
            </g>
          );
        })}

        {/* Compass Rose */}
        <g transform="translate(394, 200)">
          <circle cx="0" cy="0" r="13" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <path d="M0,-9 L3,0 L0,-2 L-3,0 Z" fill="#12372A" />
          <text x="0" y="9" textAnchor="middle" fontSize="7" fontWeight="800" fill="#475569">
            N
          </text>
        </g>
      </svg>

      {/* Zone Quick Selector & Katha Scale Legend */}
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {BIHAR_REGIONS.map((r) => {
          const selected = selectedRegionId === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelectRegion(r.id)}
              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[10px] font-semibold transition ${
                selected
                  ? "bg-[#12372A] text-white shadow-sm"
                  : "bg-white text-slate-700 ring-1 ring-stone-200 hover:bg-stone-100"
              }`}
            >
              <span className="truncate">{r.shortName}</span>
              <span
                className={`ml-1 shrink-0 rounded px-1 py-0.5 text-[9px] font-bold ${
                  selected
                    ? "bg-amber-400 text-slate-950"
                    : "bg-stone-100 text-slate-600"
                }`}
              >
                {r.defaultKathaSqFt}ft²
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
