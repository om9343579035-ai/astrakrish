# ASTRAKRISH — Pan-India Agri-Tech & ISRO Earth Observation Platform

**Live Web App:** [https://astrakrish.vercel.app](https://astrakrish.vercel.app)  
**Backend Health Endpoint:** [https://astrakrish-api.onrender.com/api/health](https://astrakrish-api.onrender.com/api/health)

ASTRAKRISH is a dual-mode, production-deployed agricultural intelligence and Earth Observation (EO) web platform built for both **Indian farmers** and **ISRO / agricultural scientists**. It bridges satellite-derived agro-meteorological analytics with accessible, 10-language voice-assisted field guidance across India.

---

## Key Capabilities

### 1. Farmer Mode (100% Localized Across 10 Indian Languages)
* **10 Languages with Zero UI Leaks:** English, Hinglish, Hindi + English (Bilingual), Hindi, Marathi, Punjabi, Tamil, Telugu, Gujarati, and Bengali across every page, calculator, dropdown, and printable PDF.
* **Neural AI Voice (`Sunein`) Across All 10 Languages:** High-clarity neural Text-to-Speech summaries on the Map and Crop Doctor so farmers can listen to irrigation, weather, soil moisture, and disease guidance effortlessly.
* **Pan-India Phonetic Search & Live Agro-Weather (`/map`):** Search any Indian village phonetically (e.g., `sitamadhi` → `Sitamarhi`) with live Open-Meteo weather, 7-day action plan, 5-day Crop Disease & Heat Early Warning Radar, and explainable stress attribution.
* **Field Mapping & Land Records:** Interactive **`Khet Naapein`** polygon area calculator (Hectares, Acres, Bigha, Guntha), Digital Khet Passbook, official DILRMP / state NIC BhuNaksha links, and printable localized **Kisan Field Health Card PDF**.
* **26-Crop Localized Planner (`/planner`):** Category, season, water-need, and sowing filters covering 26 major Indian crops with NPK, irrigation, and farmer tips.
* **Multimodal AI Crop Doctor (`/doctor`):** Gemini-powered text and image diagnosis with seamless Planner handoff, speech speed control, and voice playback.
* **Kisan Seva & Schemes Hub (`/schemes`):**
  * **PMFBY 72-Hour Claim Kit:** Live weather-backed crop-loss evidence preview and localized printable PDF.
  * **Govt Portals & In-App ICAR KVK Directory:** Verified links (`icar.org.in`, e-NAM, PM-KISAN, Soil Health Card), 23 localized KVK entries, and live GPS nearest-KVK Google Maps navigation.
  * **Spray & Fertilizer Calculator:** Live wind/rain spray safety check + Urea/DAP/MOP/Seed bag estimator.
  * **MSP & Profit Estimator + Carbon Green Income Calculator.**

### 2. Scientist Mode — ISRO EO GIS Workstation (`/science`, `/map`, `/doctor`)
* **Auto-Locked Technical English Interface** with unified Madhya Pradesh pilot AOIs (`MP-TAWA-01`, `MP-SEHORE-02`, `MP-PATAN-03`, `MP-BUDHNI-04`).
* **FAO-56 Water Balance & Dynamic `Kc` Sync:** Selecting a plot auto-syncs its crop `Kc` basis and dynamically recalculates `ETc` and Net Irrigation requirements.
* **SAR vs. Optical Curtain:** Interactive split comparison that auto-switches to Satellite Hybrid imagery for SAR RVI4 / canopy inspection.
* **Parali Burn & Carbon MRV Analytics:** Interactive dNBR burn-severity controls, presets, and verified carbon credit valuation (`tCO2e × ₹1,350`).
* **RFC 7946 GeoJSON & Technical Reports:** Inspect and download valid `.geojson` AOI files and print **ISRO-Grade EO Technical Brief PDFs** (FAO-56, SAR RVI4, Data Provenance).
* **Isolated Scientist EO Copilot:** Separate technical thread for Earth Observation analysis without mixing Farmer Mode chats.

---

## Tech Stack & Architecture

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Leaflet (OSM & Satellite Hybrid) — Deployed on **Vercel** |
| **Backend** | Python (FastAPI / Uvicorn), Google Gemini API (`gemini-2.5-flash-lite`), Neural TTS — Deployed on **Render** |
| **Live Data & Geo** | Open-Meteo Weather & FAO-56 APIs, Open-Meteo Geocoding with diacritic normalization, RFC 7946 GeoJSON |
| **Uptime & QA** | Automated 10-minute keep-alive via `cron-job.org`, End-to-End Playwright Chromium Audit |

---

## Live Production Verification

The live deployment (`astrakrish.vercel.app` + `astrakrish-api.onrender.com`) passed a **163/163 end-to-end automated Chromium QA audit (0 failures)**:
* **63/63 Full-DOM Zero-English-Leak checks** across `/`, Footer, `/map`, `/planner`, `/doctor`, and all 5 `/schemes` tabs in all 7 Indic scripts (`hi`, `mr`, `pa`, `ta`, `te`, `gu`, `bn`).
* **10/10 Live Neural TTS checks** validating HTTP 200 audio payloads and native voice routing with zero dropped words.
* **100% Farmer & Scientist regression checks** covering desktop (`1366×768`) and mobile (`390×844`) layouts, zero uncaught JS/API errors, GeoJSON RFC 7946 validity, Carbon/Kc physics math, and printable PDFs.

---

## Local Setup

### Frontend
```bash
npm install
npm run dev
```

### Backend
```bash
cd backend
python -m venv venv
pip install -r requirements.txt
# Copy .env.example to .env and add your GEMINI_API_KEY
uvicorn main:app --reload --port 8000
```

---

## Author
**Hariom Gupta**  
B.Tech — Computer Science & Engineering (AIML), LNCT Excellence, Bhopal
