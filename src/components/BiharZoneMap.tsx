import { BIHAR_REGIONS } from "../data/biharRegions";

interface BiharZoneMapProps {
  selectedRegionId: string;
  selectedDistrict: string;
  onSelectRegion: (regionId: string) => void;
}

export function BiharZoneMap({
  selectedRegionId,
  selectedDistrict,
  onSelectRegion,
}: BiharZoneMapProps) {
  const isSelected = (id: string) => selectedRegionId === id;

  const zoneFill = (id: string) =>
    isSelected(id) ? "#15803D" : "#E7E5D8";
  const zoneStroke = (id: string) =>
    isSelected(id) ? "#12372A" : "#A8A29E";
  const textFill = (id: string) =>
    isSelected(id) ? "#FFFFFF" : "#1E293B";
  const subFill = (id: string) =>
    isSelected(id) ? "#FDE68A" : "#475569";

  return (
    <div className="rounded-xl border border-stone-200 bg-[#FAF9F4] p-2.5">
      <div className="mb-1.5 flex items-center justify-between text-[11px]">
        <span className="font-bold text-slate-800">
          Bihar Agro-Climatic Zones Map (Tap Zone)
        </span>
        <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-900">
          {selectedDistrict}
        </span>
      </div>

      <svg
        viewBox="0 0 420 215"
        className="w-full"
        role="img"
        aria-label="Interactive map of Bihar divided into four agro-climatic zones"
      >
        {/* Zone I: North-West (Tirhut / Saran / Champaran) */}
        <g
          onClick={() => onSelectRegion("north-tirhut")}
          className="cursor-pointer transition-opacity hover:opacity-90"
        >
          <path
            d="M36,24 L198,28 L206,108 L44,104 L22,64 Z"
            fill={zoneFill("north-tirhut")}
            stroke={zoneStroke("north-tirhut")}
            strokeWidth="2"
          />
          <text
            x="114"
            y="58"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill={textFill("north-tirhut")}
          >
            Zone I (North-West)
          </text>
          <text
            x="114"
            y="74"
            textAnchor="middle"
            fontSize="9.5"
            fill={subFill("north-tirhut")}
          >
            Tirhut · Champaran · Saran
          </text>
          <text
            x="114"
            y="89"
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill={subFill("north-tirhut")}
          >
            1 Katha ≈ 1,760 sq ft
          </text>
        </g>

        {/* Zone II: North-East (Mithila / Kosi / Purnia) */}
        <g
          onClick={() => onSelectRegion("northeast-mithila-kosi")}
          className="cursor-pointer transition-opacity hover:opacity-90"
        >
          <path
            d="M198,28 L384,34 L396,104 L206,108 Z"
            fill={zoneFill("northeast-mithila-kosi")}
            stroke={zoneStroke("northeast-mithila-kosi")}
            strokeWidth="2"
          />
          <text
            x="298"
            y="58"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill={textFill("northeast-mithila-kosi")}
          >
            Zone II (North-East)
          </text>
          <text
            x="298"
            y="74"
            textAnchor="middle"
            fontSize="9.5"
            fill={subFill("northeast-mithila-kosi")}
          >
            Darbhanga · Kosi · Purnia
          </text>
          <text
            x="298"
            y="89"
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill={subFill("northeast-mithila-kosi")}
          >
            1 Katha ≈ 1,815 sq ft
          </text>
        </g>

        {/* Zone IIIB: South-West & Central (Patna / Magadh / Shahabad) */}
        <g
          onClick={() => onSelectRegion("central-patna")}
          className="cursor-pointer transition-opacity hover:opacity-90"
        >
          <path
            d="M44,114 L232,116 L224,192 L34,186 L20,144 Z"
            fill={zoneFill("central-patna")}
            stroke={zoneStroke("central-patna")}
            strokeWidth="2"
          />
          <text
            x="130"
            y="147"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill={textFill("central-patna")}
          >
            Zone IIIB (Central/SW)
          </text>
          <text
            x="130"
            y="163"
            textAnchor="middle"
            fontSize="9.5"
            fill={subFill("central-patna")}
          >
            Patna · Gaya · Nalanda · Rohtas
          </text>
          <text
            x="130"
            y="178"
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill={subFill("central-patna")}
          >
            1 Katha = 1,361.25 sq ft
          </text>
        </g>

        {/* Zone IIIA: South-East (Bhagalpur / Munger / BAU Sabour) */}
        <g
          onClick={() => onSelectRegion("east-bhagalpur")}
          className="cursor-pointer transition-opacity hover:opacity-90"
        >
          <path
            d="M232,116 L392,112 L372,186 L224,192 Z"
            fill={zoneFill("east-bhagalpur")}
            stroke={zoneStroke("east-bhagalpur")}
            strokeWidth="2"
          />
          <text
            x="308"
            y="147"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill={textFill("east-bhagalpur")}
          >
            Zone IIIA (South-East)
          </text>
          <text
            x="308"
            y="163"
            textAnchor="middle"
            fontSize="9.5"
            fill={subFill("east-bhagalpur")}
          >
            Bhagalpur · Munger · Khagaria
          </text>
          <text
            x="308"
            y="178"
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill={subFill("east-bhagalpur")}
          >
            1 Katha = 1,361.25 sq ft
          </text>
        </g>

        {/* Ganga River Divider */}
        <path
          d="M18,109 Q120,104 210,111 T402,108"
          fill="none"
          stroke="#0284C7"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <rect
          x="176"
          y="101"
          width="68"
          height="15"
          rx="7"
          fill="#E0F2FE"
          stroke="#0284C7"
          strokeWidth="1"
        />
        <text
          x="210"
          y="112"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="700"
          fill="#0369A1"
        >
          River Ganga
        </text>
      </svg>

      <div className="mt-1.5 flex flex-wrap gap-1">
        {BIHAR_REGIONS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => onSelectRegion(r.id)}
            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
              selectedRegionId === r.id
                ? "bg-[#12372A] text-white"
                : "bg-white text-slate-600 ring-1 ring-stone-200 hover:bg-stone-100"
            }`}
          >
            {r.shortName}
          </button>
        ))}
      </div>
    </div>
  );
}
