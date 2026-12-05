# FasalGuard Bihar

**Offline-First AI Crop Health Triage & Exact Katha/Tank Dosage Calculator for Bihar Farmers**

Built for **PromptWars x Quad Patna (Hack2Skill | Google for Developers | Quad AI)** under the theme *AgriTech Bihar: Empowering Farmers Through Technology*.

---

## 1. The Ground Problem in Bihar

Smallholder farmers in Bihar face three interconnected bottlenecks during the **Growing (Pests & Disease / Health Checkups)** stage of the crop cycle:

1. **Agro-Dealer Dependency & Misdiagnosis:** Because public agricultural extension capacity is stretched thin, local agri-input dealers act as the *de facto* plant doctors. Farmers bring infected leaves to shops and are frequently sold costly broad-spectrum chemical cocktails—for example, spraying fungicides on **Bacterial Leaf Blight** or **Zinc Deficiency (Khaira)** in Paddy.
2. **The *Katha–Bigha* vs. Metric Label Dosage Trap:** Pesticide labels prescribe dosages in `ml/acre` or `g/acre`, while farmers in Bihar manage fragmented plots measured in **Katha, Bigha, and Decimal**—and 1 Katha itself varies by region (e.g., `1,361.25 sq ft` in Patna/South Bihar vs. `~1,760–1,815+ sq ft` in parts of Tirhut/Mithila/Kosi). Rough mental math causes overdosing (crop burn, residue, wasted money) or underdosing (pest resistance).
3. **Patchy Field Internet & Basic Smartphones:** Farmers stand in fields with budget Android devices and unreliable 2G/3G signal, where uploading multi-megabyte photos or waiting on cloud-only apps fails.

---

## 2. Solution Overview ("Pick One. Go Deep.")

**FasalGuard Bihar** is a lightweight, mobile-first **Progressive Web App (PWA)** focused deeply on **Crop Triage + Safe Per-Katha Dosage Planning** for Bihar's core crops (**Paddy, Maize, Wheat, and Potato**):

* **Bihar Regional Land & Katha Calculator:** Auto-configures local *Katha* square-footage presets across Bihar's 4 agro-climatic zones (Patna/Magadh, Bhagalpur/BAU Sabour Belt, Tirhut/Champaran, Mithila/Kosi), supports `Katha`, `Bigha`, `Decimal`, and `Acre`, and converts ICAR/BAU Sabour per-acre label dosages into exact **grams/ml per knapsack tank (`12L–20L`)** and **exact total product to buy** (preventing dealer upselling).
* **Hybrid AI + 0-kbps Offline Triage Engine:**
  * **Online Mode:** Compresses smartphone leaf photos **client-side to <95 KB JPEG** via HTML5 Canvas and sends them with district/weather context to **Google Gemini (`gemini-2.5-flash`)** via a secure Vercel serverless endpoint (`/api/diagnose`). Gemini returns structured differential reasoning grounded in verified ICAR/BAU Sabour recommendations (preventing hallucinated chemical doses).
  * **Offline Mode (`0 kbps`):** Uses a Service Worker (`sw.js`) + bundled Bihar Agronomy Knowledge Base (`17` major Bihar conditions including Bacterial, Fungal, Insect, and Nutrient lookalikes) + visual symptom chips. Includes an **Offline Photo Queue** (`localStorage`) so photos captured without signal can be synced to Gemini AI later, plus a one-click **"Test Offline Mode"** toggle in the header.
* **IPM-First & Anti-Misdiagnosis Guardrails:** Prioritizes free cultural/IPM steps (draining water for BPH, pheromone traps / sand-lime whorl control for Maize Fall Armyworm) before recommending generic active ingredients, WHO/CIB toxicity color badges, and Pre-Harvest Interval (PHI) warnings.

---

## 3. Tech Stack

* **Frontend:** React 18, TypeScript, Vite 5, Tailwind CSS (mobile-first, high-contrast daylight UI)
* **Offline PWA:** Web App Manifest (`public/manifest.json`), Service Worker (`public/sw.js`), HTML5 Canvas client-side image compressor, `localStorage` persistence & offline sync queue
* **AI Backend:** Vercel Serverless Function (`api/diagnose.ts`) calling Google Gemini API (`gemini-2.5-flash`) with strict JSON schema output

---

## 4. Local Development & Deployment

### Environment Variables
Create `.env` (or set in Vercel Project Settings):
```bash
GEMINI_API_KEY=your_google_ai_studio_api_key
GEMINI_MODEL=gemini-2.5-flash
```

### Run Locally
```bash
npm install
npm run dev
```

### Build for Production
```bash
npm run build
```

### Deploy on Vercel
1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add `GEMINI_API_KEY` in **Settings → Environment Variables**.
4. Deploy — Vite builds `dist/` and Vercel automatically serves `/api/diagnose` and `/api/health`.
