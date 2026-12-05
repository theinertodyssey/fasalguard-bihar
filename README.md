# FasalGuard Bihar

> **Offline-First AI Crop Health Triage, Visual Symptom Guide & Exact Katha/Tank Dosage Calculator for Bihar Farmers**

**Live App:** https://fasal-triage-bihar.vercel.app  
**GitHub Repository:** https://github.com/theinertodyssey/fasalguard-bihar  
**Built for:** *PromptWars x Quad Patna* (`Hack2Skill | Google for Developers | Quad AI` — AgriTech Bihar)

---

## 1. The Exact Problem Bihar Farmers Face

Every season across Bihar's core cropping systems (**Paddy, Maize, Wheat, and Potato**), smallholder farmers lose significant yield and income during the **Growing (Pests & Disease)** stage due to three systemic field bottlenecks:

1. **The Agro-Dealer Extension Gap & Misdiagnosis:** Public block/KVK extension officers are heavily outnumbered, making local agro-input dealers the *de facto* plant doctors. Farmers bring infected leaves to shops and are frequently sold costly, broad-spectrum chemical cocktails—for example, spraying fungicides on **Bacterial Leaf Blight** or **Zinc Deficiency (Khaira)** in Paddy.
2. **The *Katha–Bigha* vs. Metric Label Dosage Trap:** Pesticide labels prescribe doses in `ml/acre` or `g/acre`, while farmers manage fragmented plots measured in **Katha, Bigha, and Decimal**. Worse, **1 Katha varies regionally across Bihar** (`1,361.25 sq ft` in Patna/Central/South Bihar vs. `~1,760–1,815 sq ft` in Tirhut/Mithila/Kosi). Guessing conversions leads to overdosing (crop burn, chemical residue, wasted money) or underdosing (pest resistance).
3. **Basic Smartphones & Patchy Field Internet:** Farmers work in fields with budget Android phones and unreliable 2G/3G connectivity, where uploading multi-megabyte photos or relying on cloud-only apps breaks down.

---

## 2. How FasalGuard Bihar Solves It ("Pick One. Go Deep.")

FasalGuard Bihar is a lightweight, mobile-first **Progressive Web App (PWA)** focused end-to-end on **fast field triage and exact per-Katha/per-tank safe dosage calculation**:

### Live App Walkthrough

| 1. Plot, Bihar Zone Map & Crop | 2. Visual Symptoms & Live Weather | 3. Diagnosis & Reference Photos | 4. IPM First & Exact Katha Dose |
| :---: | :---: | :---: | :---: |
| ![Step 1 Plot & Bihar Zone Map](docs/screenshots/step1-plot-and-map.png) | ![Step 2 Symptoms & Auto Weather](docs/screenshots/step2-symptoms-weather.png) | ![Step 3 Diagnosis & Reference Photos](docs/screenshots/step3-diagnosis-reference.png) | ![Step 3 IPM & Katha Dosage](docs/screenshots/step3-ipm-dosage.png) |

---

## 3. Key Capabilities

* **Interactive Bihar 4 Agro-Climatic Zones Map & GPS Auto-Detect:**
  * Tap any zone across the **River Ganga** (`Zone I NW`, `Zone II NE Kosi`, `Zone IIIB Central/SW`, `Zone IIIA SE / BAU Sabour`) or tap **Auto-Detect Location** to match GPS coordinates against an offline 38-district Bihar coordinate index and auto-configure the regional *Katha* square-footage scale.
  * Includes a scaled **Visual Plot vs. 1 Acre** grid graphic and supports `Katha`, `Bigha`, universal `Decimal`, and `Acre` units alongside `12L–20L` knapsack sprayer tank sizes.
* **Hybrid AI (`gemini-3.5-flash`) + 0-kbps Offline Triage Engine:**
  * **Online Mode:** Smartphone photos are compressed client-side via HTML5 Canvas to **<95 KB JPEG** for 2G/3G networks and analyzed by **Google Gemini (`gemini-3.5-flash`)** via `/api/diagnose`.
  * **Specific Custom-Disease Detection + Multi-Source Sample Photos:** Matches verified ICAR/BAU Sabour presets when applicable, and for any unlisted/different disease (e.g., *Rice False Smut*), Gemini returns a full custom pathology breakdown while the backend fetches reference photos from **Wikipedia, Wikimedia Commons, and Openverse** so farmers can visually compare symptoms.
  * **Offline Mode (`0 kbps`):** Bundled Service Worker (`sw.js`) + **22-condition ICAR/BAU Sabour Bihar agronomy matrix** (including nutrient lookalikes like *Paddy Khaira* and *Maize Nitrogen Deficiency*) + visual symptom cards + **Offline Photo Sync Queue** in `localStorage`. Includes a 1-click **"Test Offline Mode"** toggle in the header.
* **Live Field Weather Trigger Auto-Detection:**
  * Queries **Open-Meteo** for the farmer's district/GPS coordinates (`°C`, `% RH`, precipitation) and automatically activates relevant Bihar disease triggers (`Morning fog / high dew`, `Standing water / flood`, `Cloudy & humid`, `Hot & dry spell`).
* **Natural Neural Voice Readout ("Read Aloud"):**
  * Uses **Gemini Neural TTS (`gemini-2.5-flash-preview-tts` / `24 kHz WAV`)** via `/api/tts` when online for clear, natural spoken instructions (diagnosis, IPM steps, exact `g`/`ml` per tank, and pre-harvest wait), with automatic fallback to smart-ranked browser `SpeechSynthesis` offline.
* **IPM-First & Anti-Dealer-Upsell Safeguards:**
  * Displays free cultural/IPM steps first (`Water & Drain`, `Rogue / Remove`, `Trap / Balance`), generic ICAR active ingredients (never brand-pushed), WHO toxicity diamond classification, Pre-Harvest Interval (PHI), PPE safety strip, exact **dose per tank**, **total quantity to buy**, and a one-tap **Copy Card** / **Print** shop summary.

---

## 4. Bihar Agro-Climatic & Katha Reference Built Into the App

| Zone | Districts Covered (Sample) | Key Climate / Crop Risk | Regional 1 Katha Scale |
| :--- | :--- | :--- | :--- |
| **Zone I (North-West)** | Muzaffarpur, Vaishali, Champaran, Saran | Waterlogging in *chaur* lands, winter fog | `~1,760 sq ft` (editable) |
| **Zone II (North-East)** | Darbhanga, Madhubani, Purnia, Saharsa, Kosi | Kosi/Bagmati flood humidity, Rabi maize | `~1,815 sq ft` (editable) |
| **Zone IIIA (South-East)** | Bhagalpur, Munger, Khagaria, Banka | Ganga *diara* floods, BAU Sabour belt | `1,361.25 sq ft` |
| **Zone IIIB (Central / SW)** | Patna, Nalanda, Gaya, Rohtas, Bhojpur | Heat/drought stress in Rabi | `1,361.25 sq ft` |

---

## 5. System Architecture

```mermaid
flowchart LR
    U[Farmer Smartphone PWA] -->|Offline 0 kbps| SW[Service Worker + 22-Condition Bihar KB]
    U -->|GPS Coords| G[Offline 38-District Matcher]
    U -->|Weather Check| W[Open-Meteo Live Weather API]
    U -->|Photo <95KB + Symptoms| API["/api/diagnose (Vercel Serverless)"]
    API --> GEM[Gemini 3.5 Flash Vision/JSON]
    API -->|Custom Disease Samples| IMG[Wikipedia + Wikimedia + Openverse]
    U -->|Read Aloud| TTS["/api/tts (Gemini 2.5 Flash TTS -> 24kHz WAV)"]
```

---

## 6. Tech Stack

* **Frontend:** React 18, TypeScript, Vite 5, Tailwind CSS, Lucide Icons
* **Offline PWA:** Web App Manifest (`public/manifest.json`), Service Worker (`public/sw.js`), HTML5 Canvas `<95 KB` image compression, `localStorage` field log & offline sync queue
* **Serverless AI & Voice:** Vercel Serverless Functions (`api/diagnose.ts`, `api/tts.ts`, `api/health.ts`) powered by Google Gemini API
* **Geolocation & Weather:** Offline 38-district Bihar Haversine matcher + Open-Meteo Forecast API

---

## 7. Local Development & Deployment

### Environment Variables
Create `.env` locally (or configure in **Vercel Project Settings → Environment Variables**):
```bash
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash
```

### Run Locally
```bash
npm install
npm run dev
```

### Production Build
```bash
npm run build
```

### Deploy on Vercel
```bash
npx vercel --prod
```
