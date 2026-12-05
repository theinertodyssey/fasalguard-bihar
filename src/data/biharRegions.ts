export interface BiharRegion {
  id: string;
  name: string;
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
    agroZone: "South Bihar Alluvial Plains",
    defaultKathaSqFt: 1361.25,
    kathaNote: "Standard Patna/South Bihar scale: 1 Katha = 1,361.25 sq ft (3.125 Decimals).",
    climateRisk: "Heat stress & groundwater depletion in Rabi; erratic monsoon onset.",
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
    agroZone: "South-East Bihar / BAU Sabour Belt",
    defaultKathaSqFt: 1361.25,
    kathaNote: "Common scale ~1,361.25 sq ft (some riverine blocks use custom laggi—adjust if needed).",
    climateRisk: "Diara flooding near Ganga/Kosi confluence; high winter maize & paddy density.",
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
    agroZone: "North-West Alluvial Plains (Gandak Basin)",
    defaultKathaSqFt: 1760,
    kathaNote: "Tirhut local Katha is commonly larger (~1,760 sq ft); verify on your Khatiyan or use Decimal.",
    climateRisk: "High humidity, waterlogging in low-lying chaur lands, winter fog.",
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
    agroZone: "North-East Alluvial Plains (Kosi-Mahananda)",
    defaultKathaSqFt: 1815,
    kathaNote: "Mithila/Kosi Katha varies (1,760–1,901 sq ft by local laggi pole); Decimal (435.6 sq ft) is always exact.",
    climateRisk: "Recurring Kosi/Bagmati flood humidity; heavy winter maize & makhana/paddy belt.",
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

export const WEATHER_TAGS = [
  "Morning fog / high dew",
  "Standing water / flood",
  "Hot & dry spell",
  "Recent heavy urea (nitrogen) dose",
  "Cloudy & humid for 3+ days",
];
