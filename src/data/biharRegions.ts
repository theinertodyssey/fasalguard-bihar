export interface BiharRegion {
  id: string;
  name: string;
  shortName: string;
  agroZone: string;
  defaultKathaSqFt: number;
  kathaNote: string;
  climateRisk: string;
  districts: string[];
}

export const BIHAR_REGIONS: BiharRegion[] = [
  {
    id: "central-patna",
    name: "Patna, Nalanda & Magadh (Zone IIIB)",
    shortName: "Zone IIIB · South-West & Central",
    agroZone: "South Bihar Alluvial Plains",
    defaultKathaSqFt: 1361.25,
    kathaNote:
      "Standard Patna/South Bihar scale: 1 Katha = 1,361.25 sq ft (3.125 Decimals).",
    climateRisk:
      "Heat stress & groundwater depletion in Rabi; erratic monsoon onset.",
    districts: [
      "Patna",
      "Nalanda",
      "Gaya",
      "Nawada",
      "Aurangabad",
      "Jehanabad",
      "Arwal",
      "Bhojpur",
      "Buxar",
      "Rohtas",
      "Kaimur",
    ],
  },
  {
    id: "east-bhagalpur",
    name: "Bhagalpur, Munger & Khagaria (Zone IIIA)",
    shortName: "Zone IIIA · South-East (BAU Sabour)",
    agroZone: "South-East Bihar / BAU Sabour Belt",
    defaultKathaSqFt: 1361.25,
    kathaNote:
      "Common scale ~1,361.25 sq ft (some riverine blocks use custom laggi—adjust if needed).",
    climateRisk:
      "Diara flooding near Ganga/Kosi confluence; high winter maize & paddy density.",
    districts: [
      "Bhagalpur",
      "Banka",
      "Munger",
      "Khagaria",
      "Begusarai",
      "Lakhisarai",
      "Sheikhpura",
      "Jamui",
    ],
  },
  {
    id: "north-tirhut",
    name: "Muzaffarpur, Vaishali & Champaran (Zone I)",
    shortName: "Zone I · North-West (Tirhut/Saran)",
    agroZone: "North-West Alluvial Plains (Gandak Basin)",
    defaultKathaSqFt: 1760,
    kathaNote:
      "Tirhut local Katha is commonly larger (~1,760 sq ft); verify on your Khatiyan or use Decimal.",
    climateRisk:
      "High humidity, waterlogging in low-lying chaur lands, winter fog.",
    districts: [
      "Muzaffarpur",
      "Vaishali",
      "Samastipur",
      "Sitamarhi",
      "Sheohar",
      "East Champaran",
      "West Champaran",
      "Saran",
      "Siwan",
      "Gopalganj",
    ],
  },
  {
    id: "northeast-mithila-kosi",
    name: "Darbhanga, Purnia & Kosi Belt (Zone II)",
    shortName: "Zone II · North-East (Mithila/Kosi)",
    agroZone: "North-East Alluvial Plains (Kosi-Mahananda)",
    defaultKathaSqFt: 1815,
    kathaNote:
      "Mithila/Kosi Katha varies (1,760–1,901 sq ft by local laggi pole); Decimal (435.6 sq ft) is always exact.",
    climateRisk:
      "Recurring Kosi/Bagmati flood humidity; heavy winter maize & makhana/paddy belt.",
    districts: [
      "Darbhanga",
      "Madhubani",
      "Saharsa",
      "Supaul",
      "Madhepura",
      "Purnia",
      "Katihar",
      "Araria",
      "Kishanganj",
    ],
  },
];

export const DISTRICT_COORDS: Record<string, [number, number]> = {
  Patna: [25.5941, 85.1376],
  Nalanda: [25.1367, 85.4439],
  Gaya: [24.7914, 85.0002],
  Nawada: [24.8866, 85.5435],
  Aurangabad: [24.7521, 84.3742],
  Jehanabad: [25.2135, 84.9866],
  Arwal: [25.2496, 84.6828],
  Bhojpur: [25.5542, 84.6634],
  Buxar: [25.5647, 83.9777],
  Rohtas: [24.9537, 84.0176],
  Kaimur: [25.0439, 83.6079],
  Bhagalpur: [25.2425, 86.9842],
  Banka: [24.8871, 86.9219],
  Munger: [25.3708, 86.4734],
  Khagaria: [25.5029, 86.4701],
  Begusarai: [25.4182, 86.1272],
  Lakhisarai: [25.1725, 86.0915],
  Sheikhpura: [25.1396, 85.8442],
  Jamui: [24.9277, 86.2248],
  Muzaffarpur: [26.1197, 85.391],
  Vaishali: [25.6889, 85.2096],
  Samastipur: [25.8629, 85.781],
  Sitamarhi: [26.5931, 85.4892],
  Sheohar: [26.5162, 85.2943],
  "East Champaran": [26.647, 84.9165],
  "West Champaran": [26.8027, 84.5023],
  Saran: [25.7813, 84.7499],
  Siwan: [26.2243, 84.36],
  Gopalganj: [26.4673, 84.4366],
  Darbhanga: [26.1542, 85.8918],
  Madhubani: [26.3537, 86.0717],
  Saharsa: [25.8835, 86.5999],
  Supaul: [26.1246, 86.6052],
  Madhepura: [25.9216, 86.7945],
  Purnia: [25.7771, 87.4753],
  Katihar: [25.5521, 87.5719],
  Araria: [26.1489, 87.5153],
  Kishanganj: [26.1023, 87.943],
};

export function findNearestBiharDistrict(lat: number, lng: number): {
  district: string;
  region: BiharRegion;
  distanceKm: number;
} {
  let bestDistrict = "Patna";
  let bestDist = Infinity;

  for (const [name, [dLat, dLng]] of Object.entries(DISTRICT_COORDS)) {
    const dLatRad = ((dLat - lat) * Math.PI) / 180;
    const dLngRad = ((dLng - lng) * Math.PI) / 180;
    const a =
      Math.sin(dLatRad / 2) ** 2 +
      Math.cos((lat * Math.PI) / 180) *
        Math.cos((dLat * Math.PI) / 180) *
        Math.sin(dLngRad / 2) ** 2;
    const km = 2 * 6371 * Math.asin(Math.sqrt(a));
    if (km < bestDist) {
      bestDist = km;
      bestDistrict = name;
    }
  }

  const region =
    BIHAR_REGIONS.find((r) => r.districts.includes(bestDistrict)) ||
    BIHAR_REGIONS[0];

  return {
    district: bestDistrict,
    region,
    distanceKm: Math.round(bestDist),
  };
}

export const WEATHER_TAGS = [
  "Morning fog / high dew",
  "Standing water / flood",
  "Hot & dry spell",
  "Recent heavy urea (nitrogen) dose",
  "Cloudy & humid for 3+ days",
];
