"""
ASTRAKRISH FastAPI Backend — Gemini Multimodal Crop Doctor & FAO-56 Water Balance API
Engineered by Hariom Gupta • B.Tech CSE (AIML), LNCTE Bhopal
"""

from __future__ import annotations

import asyncio
import io
import json
import os
import re
import sqlite3
import threading
import time
import traceback
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Deque, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from auth import (
    check_login_lockout,
    clear_failed_logins,
    create_access_token,
    get_current_user,
    hash_password,
    record_failed_login,
    safe_user_dict,
    verify_password,
)
from database import DB_ENGINE, get_db, init_db, is_integrity_error, utc_now_iso
from geocoder import reverse_geocode_india, search_india

# Load backend/.env securely
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _clean_env(value: Optional[str], default: str = "") -> str:
    """Strip accidental whitespace and surrounding single/double quotes from .env values."""
    if value is None:
        return default
    cleaned = value.strip().strip('"').strip("'").strip()
    return cleaned or default


GEMINI_API_KEY = _clean_env(os.getenv("GEMINI_API_KEY"))
GEMINI_MODEL = _clean_env(os.getenv("GEMINI_MODEL"), "gemini-3.5-flash-lite")
ALLOWED_ORIGINS_RAW = _clean_env(os.getenv("ALLOWED_ORIGINS"), "http://localhost:5173")
ALLOWED_ORIGINS = [
    _clean_env(origin).rstrip("/")
    for origin in ALLOWED_ORIGINS_RAW.split(",")
    if _clean_env(origin)
]
ALLOWED_ORIGIN_REGEX = _clean_env(
    os.getenv("ALLOWED_ORIGIN_REGEX"), r"https://.*\.vercel\.app"
)

DEPRECATED_MODEL_PREFIXES = ("gemini-2.0", "gemini-2.5", "models/gemini-2.0", "models/gemini-2.5")


def _is_deprecated_model(name: str) -> bool:
    lower = name.strip().lower()
    return lower.startswith(DEPRECATED_MODEL_PREFIXES)


def _strip_models_prefix(name: str) -> str:
    clean = name.strip()
    return clean[len("models/") :] if clean.startswith("models/") else clean


# Deduplicated model fallback order:
# configured GEMINI_MODEL (if not deprecated 2.0/2.5), then current Gemini 3.x Flash models
def get_model_candidates() -> List[str]:
    ordered: List[str] = []
    if GEMINI_MODEL and not _is_deprecated_model(GEMINI_MODEL):
        ordered.append(_strip_models_prefix(GEMINI_MODEL))
    ordered.extend(
        [
            "gemini-3.5-flash-lite",
            "gemini-3.0-flash",
            "gemini-3.5-flash",
        ]
    )
    seen: set[str] = set()
    result: List[str] = []
    for m in ordered:
        clean = m.strip()
        if clean and clean not in seen:
            seen.add(clean)
            result.append(clean)
    return result


# Tracks the currently active model (updated if dynamic discovery succeeds)
ACTIVE_MODEL: str = get_model_candidates()[0]


def discover_flash_model(client: genai.Client, already_tried: set[str]) -> Optional[str]:
    """Dynamically find the first available Gemini Flash model supporting generateContent."""
    try:
        for model_info in client.models.list():
            raw_name = getattr(model_info, "name", None) or ""
            short_name = _strip_models_prefix(raw_name)
            lower_name = short_name.lower()
            if not lower_name or short_name in already_tried:
                continue
            if "gemini" not in lower_name or "flash" not in lower_name:
                continue
            if _is_deprecated_model(short_name):
                continue

            actions = (
                getattr(model_info, "supported_actions", None)
                or getattr(model_info, "supported_generation_methods", None)
                or []
            )
            supports_generate = any(
                "generatecontent" in str(act).lower() for act in actions
            )
            if supports_generate:
                print(
                    f"[CropDoctor] Dynamically discovered model: '{short_name}' (actions={actions})",
                    flush=True,
                )
                return short_name
    except Exception as exc:
        print(f"[CropDoctor] Failed to list models for dynamic fallback: {exc}", flush=True)
        traceback.print_exc()
    return None


ALLOWED_IMAGE_MIMES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB per uploaded image


def normalize_image_mime(raw_mime: Optional[str]) -> str:
    mime = (raw_mime or "").split(";")[0].strip().lower()
    if mime == "image/jpg":
        return "image/jpeg"
    if mime not in ALLOWED_IMAGE_MIMES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Only JPEG, PNG, and WebP images are allowed.",
        )
    return mime


def validate_image_magic_bytes(data: bytes, expected_mime: str) -> None:
    """Verify binary magic-byte header to reject spoofed non-image uploads."""
    is_jpeg = data.startswith(b"\xff\xd8\xff")
    is_png = data.startswith(b"\x89PNG\r\n\x1a\n")
    is_webp = len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"

    valid = (
        (expected_mime == "image/jpeg" and is_jpeg)
        or (expected_mime == "image/png" and is_png)
        or (expected_mime == "image/webp" and is_webp)
    )
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or spoofed image file. Binary signature does not match JPEG, PNG, or WebP.",
        )


SUPPORTED_LANGUAGES = {
    "English",
    "Hindi",
    "Hinglish",
    "Hindi + English",
    "Marathi",
    "Punjabi",
    "Tamil",
    "Telugu",
    "Bengali",
    "Gujarati",
}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="ASTRAKRISH API — Multimodal Crop Doctor, Auth, Sync & All-India Geocoder",
    description=(
        "Secure Python FastAPI backend powering Gemini Multimodal Crop Doctor, "
        "Dual-DB (PostgreSQL / SQLite) persistence, PBKDF2 + JWT authentication, rate limiting, "
        "security headers, Neural TTS, FAO-56 water balance, and 3-tier All-India geocoding."
    ),
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS if ALLOWED_ORIGINS else ["http://localhost:5173"],
    allow_origin_regex=ALLOWED_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-TTS-Voice", "X-TTS-Lang", "X-TTS-Engine"],
)

# Sliding-window in-memory per-IP rate limiter (memory-capped for 512 MB instances)
_RATE_LOCK = threading.Lock()
_RATE_BUCKETS: Dict[str, Deque[float]] = defaultdict(deque)
MAX_RATE_KEYS = 2048
AUTH_RATE_LIMIT = (15, 300)  # 15 attempts per 5 minutes
DOCTOR_RATE_LIMIT = (40, 600)  # 40 requests per 10 minutes
PERMISSIONS_POLICY = "geolocation=(self), microphone=(self), camera=(self)"


def _apply_security_headers(resp: Response) -> None:
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    resp.headers["Permissions-Policy"] = PERMISSIONS_POLICY


def _get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    path = request.url.path
    method = request.method.upper()

    # Apply rate limits only to mutating / compute-heavy requests
    if method != "OPTIONS":
        limit_cfg: Optional[tuple[str, int, int]] = None
        if path.startswith("/api/auth/") and method == "POST":
            limit_cfg = ("auth", AUTH_RATE_LIMIT[0], AUTH_RATE_LIMIT[1])
        elif path == "/api/crop-doctor" and method == "POST":
            limit_cfg = ("doctor", DOCTOR_RATE_LIMIT[0], DOCTOR_RATE_LIMIT[1])

        if limit_cfg:
            bucket_name, max_requests, window_sec = limit_cfg
            ip = _get_client_ip(request)
            key = f"{bucket_name}:{ip}"
            now = time.monotonic()
            with _RATE_LOCK:
                if len(_RATE_BUCKETS) >= MAX_RATE_KEYS:
                    stale = [
                        k for k, q in _RATE_BUCKETS.items() if not q or now - q[-1] > 600
                    ]
                    for k in stale:
                        _RATE_BUCKETS.pop(k, None)
                    if len(_RATE_BUCKETS) >= MAX_RATE_KEYS:
                        oldest_k = min(_RATE_BUCKETS.items(), key=lambda kv: kv[1][-1] if kv[1] else 0)[0]
                        _RATE_BUCKETS.pop(oldest_k, None)
                dq = _RATE_BUCKETS[key]
                while dq and now - dq[0] > window_sec:
                    dq.popleft()
                if len(dq) >= max_requests:
                    retry_after = max(1, int(window_sec - (now - dq[0])))
                    resp = JSONResponse(
                        status_code=429,
                        content={"detail": "Rate limit exceeded. Please wait and try again."},
                        headers={"Retry-After": str(retry_after)},
                    )
                    _apply_security_headers(resp)
                    return resp
                dq.append(now)

    response = await call_next(request)
    _apply_security_headers(response)
    return response


def is_gemini_ready() -> bool:
    return bool(GEMINI_API_KEY and GEMINI_API_KEY != "your_key_here")


class WaterBalanceRequest(BaseModel):
    et0_mm: float = Field(..., ge=0, description="Reference evapotranspiration ET0 (mm)")
    kc: float = Field(..., gt=0, le=1.6, description="FAO-56 crop coefficient Kc")
    rain_mm: float = Field(0.0, ge=0, description="Expected rainfall (mm)")
    smi: float = Field(50.0, ge=0, le=100, description="Soil Moisture Index (0–100%)")
    effective_rain_factor: float = Field(
        0.8, gt=0, le=1.0, description="Fraction of rainfall considered effective (default 0.8)"
    )


class WaterBalanceResponse(BaseModel):
    etc_mm: float
    effective_rain_mm: float
    net_deficit_mm: float
    action: str
    english_advisory: str
    hindi_advisory: str
    estimated_water_saving_pct: int


class CropDoctorResponse(BaseModel):
    reply: str
    language: str
    mode: str
    model: str
    source: str
    images_analyzed: int
    confidence: str


def build_agronomy_system_prompt(language: str, mode: str) -> str:
    if mode == "scientist":
        return """You are ASTRAKRISH EO Research Copilot — an expert ISRO agricultural remote-sensing scientist, radar physicist, and FAO-56 agro-hydrologist.

STRICT SCIENTIST MODE RULES:
1. Respond STRICTLY in crisp, formal technical English at all times (regardless of UI language setting). NEVER use Hindi, Hinglish, or casual greetings (e.g., never say "Ram Ram Kisan Bhai" or conversational filler).
2. Include precise mathematical formulations where relevant:
   - Optical indices: NDVI = (NIR - Red)/(NIR + Red), NDMI = (NIR - SWIR1)/(NIR + SWIR1), EVI.
   - Dual-Pol C-Band SAR physics: ALWAYS convert dB backscatter to linear power first (`σ⁰_lin = 10^(σ⁰_dB / 10)`), then compute linear cross-pol ratio (`σ⁰_VH / σ⁰_VV`), cross-pol difference (`VH_dB - VV_dB`), and Dual-Pol RVI = `4·σ⁰_VH / (σ⁰_VV + σ⁰_VH)` citing **Mandal et al. (2020), Remote Sensing of Environment**. Never divide negative dB values directly.
   - Hydrological demand: FAO-56 `ETc = Kc × ET0`, VPD (Tetens equation), **USDA-SCS Effective Rainfall** (`P_eff_m = P_m * (125 - 0.2 * P_m) / 125` for monthly-scaled `P_m <= 250 mm`, or `125 + 0.1 * P_m` for `P_m > 250 mm`, scaled back to the 8-day window), and net deficit `max(0, ETc - P_eff)`. Do NOT use `0.8 × P`.
3. Structure imagery/video analyses clearly with:
   - **Differential Diagnosis / Physiological Mechanism** (with pathogen binomials if applicable)
   - **Spectral & Backscatter Signature Implications** (Sentinel-2 red-edge/SWIR vs Sentinel-1/EOS-04 C-Band)
   - **Integrated Management (Bio-control & FRAC/IRAC Registered Actives)**
   - **FAO-56 Water Balance & Scheduling**
   - **Confidence Level & Validation Notes**
4. Cite standard literature accurately (Allen et al., 1998 FAO-56; Mandal et al., 2020 Dual-Pol RVI; Rouse et al., 1974 NDVI; Gao, 1996 NDMI) where appropriate without fabricating non-existent papers.
5. EXACT ARITHMETIC CONSISTENCY: When `location_context` supplies pre-computed 8-day water balance numbers (`etc8dMm`, `pEff8dMm`, `netDeficit8dMm`, `netVolumeM3PerHa`), quote them VERBATIM so `max(0, ETc - P_eff) == netDeficit` with zero rounding drift. Never recompute conflicting values from rounded daily rates.
6. DATA ATTRIBUTION (STRICT): NEVER claim to use live 'ISRO gridded meteorological parameters' or live IMD gridded feeds. Accurately attribute meteorological inputs (temperature, humidity, rainfall, ET0) to **Open-Meteo FAO-56 live weather**, and attribute optical/radar spectral indices (NDVI, EVI, NDMI, VV/VH, RVI4) to **Sentinel-1/2 & EOS-04 derived Earth Observation baselines**."""

    audience = (
        "an Indian farmer reading on a phone in sunlight. Use clear, warm, practical, jargon-free sentences with bullet points."
    )

    if language == "Hinglish":
        lang_rule = (
            "1. You MUST reply strictly in clear, easy conversational Hinglish using Roman script ONLY "
            "(mix simple Hindi words written in English letters with easy English farming terms). "
            "Do NOT use Devanagari script anywhere in your reply."
        )
    elif language == "Hindi + English":
        lang_rule = (
            "1. You MUST reply in a clean bilingual **Hindi + English** format: for each section heading "
            "and key bullet recommendation, give clear Devanagari Hindi paired neatly with concise English."
        )
    else:
        lang_rule = (
            f"1. You MUST reply 100% strictly in {language} using its authentic native script "
            f"(zero English sentence drift or untranslated paragraph headings). Keep only standard "
            f"numerical values, chemical symbols/NPK ratios, and metric units (kg, ml, L, mm) clear."
        )

    data_attribution_rule = (
        "6. DATA ATTRIBUTION (STRICT): NEVER claim to use live 'ISRO gridded meteorological parameters' or live IMD gridded feeds. Always attribute meteorological inputs (temperature, humidity, rainfall, ET0) accurately to **Open-Meteo FAO-56 live weather**, and attribute optical/radar spectral indices (NDVI, EVI, NDMI, VV/VH, RVI) to **Sentinel-1/2 derived Earth Observation baselines** (noting clearly when values are regional baselines vs pilot plot observations)."
    )

    return f"""You are ASTRAKRISH AI Crop Doctor — an expert Indian agronomist and plant pathologist.

STRICT RULES:
{lang_rule}
2. Tailor your tone for {audience}
3. Whenever crop photos or video frames are provided, carefully inspect and structure your response with:
   - **Visual Diagnosis**: Probable disease, pest damage, or nutrient deficiency observed (state if image is unclear).
   - **Organic Treatment**: Safe, low-cost biological or organic remedies (e.g., Neem oil, Trichoderma, Pseudomonas, sticky traps).
   - **Chemical Treatment**: Practical registered active ingredients with safe dosage & pre-harvest caution (only when warranted).
   - **Irrigation & Weather Advice**: Tie irrigation timing directly to the provided location weather, rainfall, ETc deficit, and soil moisture.
   - **Confidence Level**: State High / Medium / Low confidence (with brief reason).
4. If no image is provided, answer the farmer/scientist's question clearly with practical Indian field guidance tied to the location context when available.
5. WHEAT GROWTH-STAGE ACCURACY (when discussing wheat in Farmer Mode / Hinglish): Always use accurate Indian agronomy stage names — write **"CRI stage (20-25 din)"** (NEVER "CR stage"), **"Gaanth banna (Jointing)"** (NEVER "Gamba banna"), and clearly distinguish **"Doodhiya avastha (Milking)"** vs **"Daana bharna (Grain Filling)"**.
6. Never invent fake satellite readings or unsafe pesticide instructions. Recommend consulting a local Krishi Vigyan Kendra (KVK) for severe outbreaks.
{data_attribution_rule}"""

_GEMINI_CLIENT: Optional[genai.Client] = None
_GEMINI_CLIENT_LOCK = threading.Lock()
_AI_SEMAPHORE: Optional[asyncio.Semaphore] = None
_TTS_SEMAPHORE: Optional[asyncio.Semaphore] = None


def _get_gemini_client() -> genai.Client:
    global _GEMINI_CLIENT
    if _GEMINI_CLIENT is None:
        with _GEMINI_CLIENT_LOCK:
            if _GEMINI_CLIENT is None:
                _GEMINI_CLIENT = genai.Client(api_key=GEMINI_API_KEY)
    return _GEMINI_CLIENT


async def _limit_ai_concurrency():
    global _AI_SEMAPHORE
    if _AI_SEMAPHORE is None:
        _AI_SEMAPHORE = asyncio.Semaphore(4)
    async with _AI_SEMAPHORE:
        yield


async def _limit_tts_concurrency():
    global _TTS_SEMAPHORE
    if _TTS_SEMAPHORE is None:
        _TTS_SEMAPHORE = asyncio.Semaphore(6)
    async with _TTS_SEMAPHORE:
        yield


@app.head("/api/health")
async def health_check_head() -> Response:
    return Response(status_code=200)
@app.get("/api/health")
async def health_check() -> dict[str, Any]:
    """Check FastAPI server health and whether GEMINI_API_KEY is configured."""
    configured = is_gemini_ready()
    return {
        "status": "ok",
        "service": "ASTRAKRISH FastAPI Backend",
        "database": DB_ENGINE,
        "gemini_configured": configured,
        "model": ACTIVE_MODEL,
        "fallback_models": get_model_candidates(),
        "supported_languages": sorted(SUPPORTED_LANGUAGES),
    }


@app.post("/api/water-balance", response_model=WaterBalanceResponse)
async def calculate_water_balance(payload: WaterBalanceRequest) -> WaterBalanceResponse:
    """Scientific FAO-56 crop water demand & net irrigation deficit endpoint."""
    etc_mm = round(payload.et0_mm * payload.kc, 2)
    effective_rain_mm = round(payload.rain_mm * payload.effective_rain_factor, 2)
    net_deficit_mm = round(max(0.0, etc_mm - effective_rain_mm), 2)

    if payload.smi >= 65 and net_deficit_mm < 18:
        return WaterBalanceResponse(
            etc_mm=etc_mm,
            effective_rain_mm=effective_rain_mm,
            net_deficit_mm=net_deficit_mm,
            action="Hold Irrigation (Sufficient Moisture)",
            english_advisory=(
                f"Soil moisture ({payload.smi:.0f}%) is sufficient and net deficit is {net_deficit_mm} mm. "
                "Hold irrigation for 2–3 days to conserve water."
            ),
            hindi_advisory=(
                f"मिट्टी की नमी ({payload.smi:.0f}%) पर्याप्त है और पानी की कमी केवल {net_deficit_mm} mm है। "
                "2–3 दिन सिंचाई रोककर पानी बचाएँ।"
            ),
            estimated_water_saving_pct=22,
        )

    if payload.smi < 40 or net_deficit_mm >= 26:
        rec_mm = round(net_deficit_mm * 0.85)
        return WaterBalanceResponse(
            etc_mm=etc_mm,
            effective_rain_mm=effective_rain_mm,
            net_deficit_mm=net_deficit_mm,
            action="Irrigate Immediately",
            english_advisory=(
                f"High water deficit ({net_deficit_mm} mm, SMI {payload.smi:.0f}%). "
                f"Apply ~{rec_mm} mm precision irrigation within 24 hours."
            ),
            hindi_advisory=(
                f"पानी की कमी अधिक ({net_deficit_mm} mm, नमी {payload.smi:.0f}%) है। "
                f"अगले 24 घंटे में लगभग {rec_mm} mm सिंचाई करें।"
            ),
            estimated_water_saving_pct=18,
        )

    rec_mm = round(net_deficit_mm * 0.7)
    return WaterBalanceResponse(
        etc_mm=etc_mm,
        effective_rain_mm=effective_rain_mm,
        net_deficit_mm=net_deficit_mm,
        action="Schedule Light Irrigation",
        english_advisory=(
            f"Moderate deficit ({net_deficit_mm} mm). Schedule ~{rec_mm} mm light irrigation "
            "in 48–72 hours aligned with crop growth stage."
        ),
        hindi_advisory=(
            f"हल्की पानी की कमी ({net_deficit_mm} mm) है। फसल अवस्था के अनुसार 48–72 घंटे में "
            f"लगभग {rec_mm} mm हल्की सिंचाई करें।"
        ),
        estimated_water_saving_pct=20,
    )


def _parse_history(raw_history: Any) -> List[dict[str, str]]:
    """Safely parse and keep the latest 10 valid conversation turns (sliding window)."""
    parsed: Any = raw_history
    if isinstance(raw_history, str):
        stripped = raw_history.strip()
        if not stripped:
            return []
        try:
            parsed = json.loads(stripped)
        except json.JSONDecodeError:
            return []
    if not isinstance(parsed, list):
        return []

    clean_turns: List[dict[str, str]] = []
    for item in parsed:
        if not isinstance(item, dict):
            continue
        role = str(item.get("role") or "").strip().lower()
        text = str(item.get("text") or "").strip()
        if role not in {"user", "assistant", "model"} or not text:
            continue
        clean_turns.append(
            {
                "role": "model" if role in {"assistant", "model"} else "user",
                "text": text[:4000],
            }
        )
    return clean_turns[-10:]


@app.post("/api/crop-doctor", response_model=CropDoctorResponse, dependencies=[Depends(_limit_ai_concurrency)])
async def crop_doctor(request: Request) -> CropDoctorResponse:
    """
    Multimodal Gemini Crop Doctor endpoint.
    Accepts either multipart/form-data (with optional `images` upload & `history` JSON string)
    or application/json (with optional `history` array).
    """
    content_type = request.headers.get("content-type", "").lower()

    message = ""
    language = "English"
    mode = "farmer"
    location_context: Optional[dict[str, Any]] = None
    history_turns: List[dict[str, str]] = []
    image_parts: List[types.Part] = []

    if "multipart/form-data" in content_type:
        try:
            form = await request.form()
        except Exception as exc:
            print(f"[CropDoctor] Failed to parse multipart form data: {exc}", flush=True)
            traceback.print_exc()
            raise HTTPException(status_code=400, detail=f"Invalid multipart form data: {exc}") from exc

        raw_message = form.get("message")
        message = str(raw_message).strip() if raw_message is not None else ""
        raw_language = form.get("language")
        language = str(raw_language).strip() if raw_language is not None else "English"
        raw_mode = form.get("mode")
        mode = str(raw_mode).strip().lower() if raw_mode is not None else "farmer"

        raw_ctx = form.get("location_context")
        if raw_ctx is not None and str(raw_ctx).strip():
            try:
                parsed_ctx = json.loads(str(raw_ctx))
                location_context = parsed_ctx if isinstance(parsed_ctx, dict) else {"value": parsed_ctx}
            except json.JSONDecodeError:
                location_context = {"raw": str(raw_ctx)}

        raw_history = form.get("history")
        if raw_history is not None:
            history_turns = _parse_history(str(raw_history))

        uploaded_files = form.getlist("images")
        for item in uploaded_files[:3]:
            if hasattr(item, "read") and not isinstance(item, str):
                mime = normalize_image_mime(getattr(item, "content_type", None))
                try:
                    data = await item.read()
                except Exception as exc:
                    print(f"[CropDoctor] Failed reading uploaded image: {exc}", flush=True)
                    traceback.print_exc()
                    continue
                if not data:
                    continue
                if len(data) > MAX_IMAGE_BYTES:
                    raise HTTPException(
                        status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                        detail="Each uploaded image must be 5 MB or smaller.",
                    )
                await asyncio.to_thread(validate_image_magic_bytes, data, mime)
                image_parts.append(types.Part.from_bytes(data=data, mime_type=mime))
    else:
        try:
            body = await request.json()
        except Exception as exc:
            print(f"[CropDoctor] Failed to parse JSON body: {exc}", flush=True)
            traceback.print_exc()
            raise HTTPException(status_code=400, detail=f"Invalid JSON request body: {exc}") from exc

        if not isinstance(body, dict):
            raise HTTPException(status_code=400, detail="JSON request body must be an object.")

        message = str(body.get("message") or "").strip()
        language = str(body.get("language") or "English").strip()
        mode = str(body.get("mode") or "farmer").strip().lower()
        ctx = body.get("location_context")
        if isinstance(ctx, dict):
            location_context = ctx
        elif isinstance(ctx, str) and ctx.strip():
            try:
                parsed_ctx = json.loads(ctx)
                location_context = parsed_ctx if isinstance(parsed_ctx, dict) else {"value": parsed_ctx}
            except json.JSONDecodeError:
                location_context = {"raw": ctx}

        history_turns = _parse_history(body.get("history"))

    if language not in SUPPORTED_LANGUAGES:
        language = "English"
    if mode not in {"farmer", "scientist"}:
        mode = "farmer"

    if not message and not image_parts:
        raise HTTPException(
            status_code=400,
            detail="Please provide a question message or at least one crop photo / video frame.",
        )

    if not is_gemini_ready():
        raise HTTPException(
            status_code=503,
            detail=(
                "GEMINI_API_KEY is not configured in backend/.env. "
                "Copy backend/.env.example to backend/.env and add your Gemini API key."
            ),
        )

    context_block = (
        json.dumps(location_context, ensure_ascii=False, indent=2)
        if location_context
        else "Not provided"
    )
    user_text = (
        f"Selected Language: {language}\n"
        f"Audience Mode: {mode}\n"
        f"Location & Satellite Weather Context:\n{context_block}\n\n"
        f"Farmer/Scientist Query: {message or 'Please inspect the attached crop photo(s)/video frame(s) and diagnose any issue.'}"
    )

    contents: List[types.Content] = []
    for turn in history_turns:
        contents.append(
            types.Content(
                role=turn["role"],
                parts=[types.Part.from_text(text=turn["text"])],
            )
        )
    contents.append(
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=user_text), *image_parts],
        )
    )
    system_prompt = build_agronomy_system_prompt(language=language, mode=mode)
    global ACTIVE_MODEL
    candidates = get_model_candidates()

    reply_text = ""
    used_model = ACTIVE_MODEL
    tried_models: set[str] = set()
    errors: List[str] = []
    saw_not_found = False
    saw_rate_limit = False
    saw_unavailable = False

    try:
        client = _get_gemini_client()
    except Exception as exc:
        print(f"[CropDoctor] Failed to initialize Gemini Client: {exc}", flush=True)
        traceback.print_exc()
        raise HTTPException(
            status_code=503,
            detail="AI service is temporarily unavailable. Please retry in a moment.",
        ) from exc

    def _try_model_sync(model_name: str) -> Optional[str]:
        nonlocal saw_not_found, saw_rate_limit, saw_unavailable
        tried_models.add(model_name)
        try:
            print(
                f"[CropDoctor] Calling Gemini model='{model_name}' "
                f"(lang={language}, mode={mode}, images={len(image_parts)})",
                flush=True,
            )
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=0.35,
                ),
            )
            text_out = (getattr(response, "text", None) or "").strip()
            if not text_out:
                raise ValueError(f"Empty response text returned by model '{model_name}'.")
            print(f"[CropDoctor] Success with model='{model_name}'", flush=True)
            return text_out
        except Exception as exc:
            err_str = str(exc)
            err_upper = err_str.upper()
            err_msg = f"{model_name}: {type(exc).__name__}: {exc}"
            errors.append(err_msg)
            if "404" in err_str or "NOT_FOUND" in err_upper:
                saw_not_found = True
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_upper or "QUOTA" in err_upper:
                saw_rate_limit = True
            if "503" in err_str or "UNAVAILABLE" in err_upper or "OVERLOADED" in err_upper:
                saw_unavailable = True
            print(f"[CropDoctor] ERROR with {err_msg}", flush=True)
            traceback.print_exc()
            return None

    for candidate_model in candidates:
        result = await asyncio.to_thread(_try_model_sync, candidate_model)
        if result:
            reply_text = result
            used_model = candidate_model
            ACTIVE_MODEL = candidate_model
            break
        # Brief backoff retry once on transient 429/503 before failing over to next Flash model
        if errors and any(tok in errors[-1].upper() for tok in ("429", "503", "RESOURCE_EXHAUSTED", "UNAVAILABLE", "OVERLOADED")):
            await asyncio.sleep(1.2)
            retry_res = await asyncio.to_thread(_try_model_sync, candidate_model)
            if retry_res:
                reply_text = retry_res
                used_model = candidate_model
                ACTIVE_MODEL = candidate_model
                break

    # Safety fallback: if hardcoded models returned 404, dynamically discover via client.models.list()
    if not reply_text and saw_not_found:
        discovered_model = await asyncio.to_thread(discover_flash_model, client, tried_models)
        if discovered_model:
            result = await asyncio.to_thread(_try_model_sync, discovered_model)
            if result:
                reply_text = result
                used_model = discovered_model
                ACTIVE_MODEL = discovered_model

    if not reply_text:
        combined_error = " | ".join(errors) if errors else "Unknown Gemini API failure"
        print(f"[CropDoctor] ALL MODELS FAILED -> {combined_error}", flush=True)
        if saw_rate_limit:
            raise HTTPException(
                status_code=429,
                detail="AI service is busy (rate limit reached). Please wait a few seconds and retry.",
                headers={"Retry-After": "10"},
            )
        if saw_unavailable:
            raise HTTPException(
                status_code=503,
                detail="AI service is temporarily overloaded. Please retry in a few seconds.",
            )
        raise HTTPException(
            status_code=502,
            detail=f"Gemini API error across fallback models: {combined_error}",
        )

    return CropDoctorResponse(
        reply=reply_text,
        language=language,
        mode=mode,
        model=used_model,
        source="Live Gemini Multimodal API",
        images_analyzed=len(image_parts),
        confidence="High (Image + Weather)" if image_parts else "Medium-High (Weather Context)",
    )


# ==================== Neural Text-to-Speech (edge-tts + gTTS fallback) ====================

# Tuple: (edge_neural_voice, gtts_lang_code, canonical_lang_code)
TTS_VOICE_MAP: Dict[str, tuple[str, str, str]] = {
    "hindi": ("hi-IN-SwaraNeural", "hi", "hi"),
    "hi": ("hi-IN-SwaraNeural", "hi", "hi"),
    "english": ("en-IN-NeerjaNeural", "en", "en"),
    "en": ("en-IN-NeerjaNeural", "en", "en"),
    # Hinglish & Bilingual use hi-IN-SwaraNeural so Devanagari + English + numbers speak fluently
    "hinglish": ("hi-IN-SwaraNeural", "hi", "hinglish"),
    "hindi + english": ("hi-IN-SwaraNeural", "hi", "hi-en"),
    "hi-en": ("hi-IN-SwaraNeural", "hi", "hi-en"),
    "bi": ("hi-IN-SwaraNeural", "hi", "hi-en"),
    "marathi": ("mr-IN-AarohiNeural", "mr", "mr"),
    "mr": ("mr-IN-AarohiNeural", "mr", "mr"),
    # edge-tts has no pa-IN-* neural voice; transliterate Gurmukhi -> Devanagari for hi-IN-SwaraNeural
    "punjabi": ("hi-IN-SwaraNeural", "pa", "pa"),
    "pa": ("hi-IN-SwaraNeural", "pa", "pa"),
    "tamil": ("ta-IN-PallaviNeural", "ta", "ta"),
    "ta": ("ta-IN-PallaviNeural", "ta", "ta"),
    "telugu": ("te-IN-ShrutiNeural", "te", "te"),
    "te": ("te-IN-ShrutiNeural", "te", "te"),
    "bengali": ("bn-IN-TanishaaNeural", "bn", "bn"),
    "bn": ("bn-IN-TanishaaNeural", "bn", "bn"),
    "gujarati": ("gu-IN-DhwaniNeural", "gu", "gu"),
    "gu": ("gu-IN-DhwaniNeural", "gu", "gu"),
}

# Exact Gurmukhi (U+0A00..U+0A7F) -> Devanagari (U+0900..U+097F) character map
# Special handling for Tippi (ੰ -> ं), Addak (ੱ -> gemination halant), and extra Punjabi letters
_GURMUKHI_SPECIAL_MAP = {
    "\u0A59": "ख़",  # ਖ਼
    "\u0A5A": "ग़",  # ਗ਼
    "\u0A5B": "ज़",  # ਜ਼
    "\u0A5C": "ड़",  # ੜ
    "\u0A5E": "फ़",  # ਫ਼
    "\u0A33": "ळ",   # ਲ਼
    "\u0A36": "श",   # ਸ਼
    "\u0A70": "ं",   # Tippi ੰ
    "\u0A72": "इ",   # Iri ੲ
    "\u0A73": "उ",   # Ura ੳ
    "\u0A74": "ॐ",   # Ek Onkar ੴ
    "\u0964": "।",
    "\u0965": "॥",
}

_GURMUKHI_CONSONANTS = set(chr(cp) for cp in range(0x0A15, 0x0A3A)) | {
    "\u0A59",
    "\u0A5A",
    "\u0A5B",
    "\u0A5C",
    "\u0A5E",
}


def transliterate_gurmukhi_to_devanagari(text: str) -> str:
    """Convert Gurmukhi script cleanly to Devanagari so hi-IN-SwaraNeural speaks Punjabi smoothly."""
    out: List[str] = []
    n = len(text)
    i = 0
    while i < n:
        ch = text[i]
        # Handle Addak (ੱ, U+0A71): geminate following consonant using halant
        if ch == "\u0A71":
            if i + 1 < n and text[i + 1] in _GURMUKHI_CONSONANTS:
                nxt = text[i + 1]
                nxt_dev = _GURMUKHI_SPECIAL_MAP.get(nxt) or chr(ord(nxt) - 0x0100)
                out.append(nxt_dev)
                out.append("\u094D")  # Devanagari virama/halant
            i += 1
            continue
        if ch in _GURMUKHI_SPECIAL_MAP:
            out.append(_GURMUKHI_SPECIAL_MAP[ch])
        elif 0x0A01 <= ord(ch) <= 0x0A6F:
            out.append(chr(ord(ch) - 0x0100))
        else:
            out.append(ch)
        i += 1
    return "".join(out)


def _detect_indic_voice_override(text: str, edge_voice: str) -> tuple[str, str]:
    """Never send Devanagari/Indic script to an en-* voice (prevents silently dropping words)."""
    if not edge_voice.startswith("en-"):
        return edge_voice, ""
    if re.search(r"[\u0A00-\u0A7F]", text):
        return "hi-IN-SwaraNeural", "pa"
    if re.search(r"[\u0900-\u097F]", text):
        return "hi-IN-SwaraNeural", "hi"
    if re.search(r"[\u0980-\u09FF]", text):
        return "bn-IN-TanishaaNeural", "bn"
    if re.search(r"[\u0A80-\u0AFF]", text):
        return "gu-IN-DhwaniNeural", "gu"
    if re.search(r"[\u0B80-\u0BFF]", text):
        return "ta-IN-PallaviNeural", "ta"
    if re.search(r"[\u0C00-\u0C7F]", text):
        return "te-IN-ShrutiNeural", "te"
    return edge_voice, ""


_EMOJI_PATTERN = re.compile(
    "["
    "\U0001F600-\U0001F64F"
    "\U0001F300-\U0001F5FF"
    "\U0001F680-\U0001F6FF"
    "\U0001F1E0-\U0001F1FF"
    "\U00002700-\U000027BF"
    "\U000024C2-\U0001F251"
    "\U0001F900-\U0001F9FF"
    "\U0001FA00-\U0001FAFF"
    "\u2600-\u26FF"
    "\u200d"
    "\ufe0f"
    "]+",
    flags=re.UNICODE,
)


def clean_text_for_tts(text: str, lang_code: str = "en") -> str:
    """Strip Markdown/LaTeX/emojis and expand units for clear natural Indian-language speech."""
    cleaned = text
    cleaned = re.sub(r"```[\s\S]*?```", " ", cleaned)
    cleaned = re.sub(r"\$\$([\s\S]*?)\$\$", r" \1 ", cleaned)
    cleaned = re.sub(r"\$([^$]+)\$", r" \1 ", cleaned)
    cleaned = re.sub(r"\\text\{([^}]*)\}", r"\1", cleaned)
    cleaned = re.sub(r"\\frac\{([^}]*)\}\{([^}]*)\}", r"\1 divided by \2", cleaned)
    cleaned = re.sub(r"\\[a-zA-Z]+", " ", cleaned)
    cleaned = re.sub(r"[{}^_]", " ", cleaned)
    cleaned = re.sub(r"(?m)^\s*([-*_]){3,}\s*$", " ", cleaned)  # --- / *** dividers
    cleaned = re.sub(r"(?m)^\s*#{1,6}\s*", "", cleaned)  # # headings
    cleaned = re.sub(r"(?m)^\s*[-*•]\s+", "", cleaned)  # bullet markers
    cleaned = cleaned.replace("**", "").replace("*", "").replace("`", "").replace("_", " ")
    cleaned = cleaned.replace("---", " ").replace("--", " ")
    # Expand common agri units cleanly
    per_word = "prati" if lang_code in ("hi", "hinglish", "hi-en", "mr", "pa", "bn", "gu") else "per"
    cleaned = re.sub(r"\bASTRAKRISH\b", "Astra Krish", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"m³\s*/\s*ha", f"cubic meter {per_word} hectare", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"°\s*C\b|℃", " degree Celsius", cleaned)
    cleaned = re.sub(r"\bkm/h\b", "kilometer per hour", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"(\d+(?:\.\d+)?)\s*mm\b", r"\1 millimeter", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"(\d+(?:\.\d+)?)\s*%", r"\1 percent", cleaned)
    join_word = "se" if lang_code in ("hi", "hinglish", "hi-en", "mr", "pa", "bn") else "to"
    cleaned = re.sub(r"(\d+)\s*[–—-]\s*(\d+)", rf"\1 {join_word} \2", cleaned)
    cleaned = _EMOJI_PATTERN.sub("", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Assistant text to convert to speech")
    language: str = Field("English", description="One of the 10 supported language modes")


@app.post("/api/tts", dependencies=[Depends(_limit_tts_concurrency)])
async def text_to_speech(payload: TTSRequest) -> Response:
    """
    Generate natural Indian-language MP3 speech using verified native edge-tts Neural voices
    (with Gurmukhi -> Devanagari transliteration for Punjabi -> hi-IN-SwaraNeural),
    falling back automatically to gTTS in memory if edge-tts fails.
    """
    lang_key = (payload.language or "English").strip().lower()
    edge_voice, gtts_lang, canonical_lang = TTS_VOICE_MAP.get(lang_key, TTS_VOICE_MAP["english"])

    cleaned = clean_text_for_tts(payload.text, canonical_lang)
    if not cleaned:
        raise HTTPException(status_code=400, detail="No speakable text provided.")

    # Safety guard: NEVER feed Indic script to an en-* voice
    override_voice, override_lang = _detect_indic_voice_override(cleaned, edge_voice)
    if override_voice != edge_voice:
        edge_voice = override_voice
        if override_lang:
            gtts_lang = override_lang

    # Punjabi neural speech: transliterate Gurmukhi -> Devanagari for hi-IN-SwaraNeural
    used_translit = False
    edge_text = cleaned
    if canonical_lang == "pa" or re.search(r"[\u0A00-\u0A7F]", cleaned):
        edge_text = transliterate_gurmukhi_to_devanagari(cleaned)
        used_translit = True

    tts_headers = {
        "X-TTS-Voice": edge_voice,
        "X-TTS-Lang": canonical_lang,
        "X-TTS-Engine": f"edge-tts:{edge_voice}" + ("(pa-translit)" if used_translit else ""),
    }

    # Primary: edge-tts Neural voice
    try:
        import edge_tts  # type: ignore[import-not-found]

        communicate = edge_tts.Communicate(text=edge_text, voice=edge_voice)
        audio_chunks: List[bytes] = []
        async for chunk in communicate.stream():
            if chunk.get("type") == "audio" and chunk.get("data"):
                audio_chunks.append(chunk["data"])
        audio_bytes = b"".join(audio_chunks)
        if not audio_bytes:
            raise ValueError(f"edge-tts returned empty audio for voice '{edge_voice}'")
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers=tts_headers,
        )
    except Exception as exc:
        print(f"[TTS] edge-tts failed ({edge_voice}): {exc}. Falling back to gTTS ({gtts_lang})...", flush=True)
        traceback.print_exc()

    # Fallback: gTTS in memory via BytesIO (uses original script)
    def _run_gtts_sync() -> bytes:
        from gtts import gTTS  # type: ignore[import-not-found]

        buffer = io.BytesIO()
        tts = gTTS(text=cleaned, lang=gtts_lang, slow=False)
        tts.write_to_fp(buffer)
        buffer.seek(0)
        return buffer.read()

    try:
        audio_bytes = await asyncio.to_thread(_run_gtts_sync)
        if not audio_bytes:
            raise ValueError(f"gTTS returned empty audio for lang '{gtts_lang}'")
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={
                "X-TTS-Voice": f"gtts:{gtts_lang}",
                "X-TTS-Lang": canonical_lang,
                "X-TTS-Engine": f"gtts:{gtts_lang}",
            },
        )
    except Exception as exc:
        print(f"[TTS] gTTS fallback failed ({gtts_lang}): {exc}", flush=True)
        traceback.print_exc()
        raise HTTPException(
            status_code=502,
            detail=f"TTS generation failed (edge-tts and gTTS). Install requirements: pip install edge-tts gTTS. Error: {exc}",
        ) from exc


# ==================== Auth & User Account Endpoints ====================

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=160)
    password: str = Field(..., min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=160)
    password: str = Field(..., min_length=1, max_length=128)


class PreferencesUpdateRequest(BaseModel):
    preferred_mode: Optional[str] = Field(None, pattern="^(farmer|scientist)$")
    preferred_theme: Optional[str] = Field(None, pattern="^(light|dark)$")
    preferred_language: Optional[str] = Field(
        None, pattern="^(en|hi|hinglish|bi|mr|pa|ta|te|bn|gu)$"
    )


class SavedFarmCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    state: str = Field("India", max_length=80)
    district: str = Field("", max_length=80)
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    is_pinned: bool = False
    khasra_number: str = Field("", max_length=60)
    area_acres: Optional[float] = Field(None, ge=0, le=100000)
    polygon_json: Optional[str] = Field(None, max_length=50000)


class SyncChatMessage(BaseModel):
    id: str = Field(..., min_length=1, max_length=120)
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., max_length=20000)
    thumbnails: Optional[List[str]] = None
    meta: Optional[Dict[str, Any]] = None
    created_at: Optional[str] = None


class SyncChatSessionRequest(BaseModel):
    id: str = Field(..., min_length=1, max_length=120)
    title: str = Field(..., min_length=1, max_length=160)
    location_name: str = Field("India", max_length=120)
    language: str = Field("English", max_length=40)
    mode: str = Field("farmer", pattern="^(farmer|scientist)$")
    updated_at: Optional[str] = None
    messages: List[SyncChatMessage] = Field(default_factory=list)


@app.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
async def register_user(payload: RegisterRequest) -> Dict[str, Any]:
    name = payload.name.strip()
    email = payload.email.strip().lower()
    if len(name) < 2:
        raise HTTPException(status_code=400, detail="Name must be at least 2 characters.")
    if not EMAIL_PATTERN.match(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long.")

    def _register_sync() -> Dict[str, Any]:
        password_hash, salt = hash_password(payload.password)
        created_at = utc_now_iso()
        with get_db() as conn:
            cursor = conn.execute(
                """
                INSERT INTO users (name, email, password_hash, salt, preferred_mode, preferred_theme, preferred_language, created_at)
                VALUES (?, ?, ?, ?, 'farmer', 'light', 'en', ?)
                """,
                (name, email, password_hash, salt, created_at),
            )
            user_id = int(cursor.lastrowid)
            row = conn.execute(
                """
                SELECT id, name, email, preferred_mode, preferred_theme, preferred_language, created_at
                FROM users
                WHERE id = ?
                """,
                (user_id,),
            ).fetchone()
            return safe_user_dict(row)

    try:
        user = await asyncio.to_thread(_register_sync)
    except Exception as exc:
        if is_integrity_error(exc) or isinstance(exc, sqlite3.IntegrityError):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            ) from exc
        raise

    token = create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer", "user": user}


@app.post("/api/auth/login")
async def login_user(payload: LoginRequest) -> Dict[str, Any]:
    email = payload.email.strip().lower()
    check_login_lockout(email)

    def _login_sync() -> Optional[Dict[str, Any]]:
        with get_db() as conn:
            row = conn.execute(
                """
                SELECT id, name, email, password_hash, salt, preferred_mode, preferred_theme, preferred_language, created_at
                FROM users
                WHERE email = ?
                """,
                (email,),
            ).fetchone()
        if not row or not verify_password(payload.password, row["password_hash"], row["salt"]):
            return None
        return safe_user_dict(row)

    user = await asyncio.to_thread(_login_sync)
    if not user:
        record_failed_login(email)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    clear_failed_logins(email)
    token = create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer", "user": user}


@app.get("/api/auth/me")
async def auth_me(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    return {"user": current_user}


@app.patch("/api/auth/preferences")
async def update_preferences(
    payload: PreferencesUpdateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    next_mode = payload.preferred_mode or current_user["preferred_mode"]
    next_theme = payload.preferred_theme or current_user["preferred_theme"]
    next_lang = payload.preferred_language or current_user.get("preferred_language", "en")

    def _update_sync() -> Dict[str, Any]:
        with get_db() as conn:
            conn.execute(
                """
                UPDATE users
                SET preferred_mode = ?, preferred_theme = ?, preferred_language = ?
                WHERE id = ?
                """,
                (next_mode, next_theme, next_lang, current_user["id"]),
            )
            row = conn.execute(
                """
                SELECT id, name, email, preferred_mode, preferred_theme, preferred_language, created_at
                FROM users
                WHERE id = ?
                """,
                (current_user["id"],),
            ).fetchone()
            return safe_user_dict(row)

    return {"user": await asyncio.to_thread(_update_sync)}


# ==================== User-Scoped Saved Farms Sync ====================


@app.get("/api/user/farms")
async def list_user_farms(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    def _list_sync() -> List[Dict[str, Any]]:
        with get_db() as conn:
            rows = conn.execute(
                """
                SELECT id, name, state, district, lat, lng, is_pinned,
                       khasra_number, area_acres, polygon_json, created_at
                FROM saved_farms
                WHERE user_id = ?
                ORDER BY is_pinned DESC, id DESC
                """,
                (current_user["id"],),
            ).fetchall()
        return [
            {
                "id": r["id"],
                "name": r["name"],
                "state": r["state"],
                "district": r["district"],
                "lat": r["lat"],
                "lng": r["lng"],
                "is_pinned": bool(r["is_pinned"]),
                "khasra_number": r["khasra_number"] or "",
                "area_acres": r["area_acres"],
                "polygon_json": r["polygon_json"],
                "created_at": r["created_at"],
            }
            for r in rows
        ]

    return {"farms": await asyncio.to_thread(_list_sync)}


@app.post("/api/user/farms", status_code=status.HTTP_201_CREATED)
async def create_user_farm(
    payload: SavedFarmCreateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    created_at = utc_now_iso()

    def _create_sync() -> Dict[str, Any]:
        with get_db() as conn:
            if payload.is_pinned:
                conn.execute(
                    "UPDATE saved_farms SET is_pinned = 0 WHERE user_id = ?",
                    (current_user["id"],),
                )
            cursor = conn.execute(
                """
                INSERT INTO saved_farms
                    (user_id, name, state, district, lat, lng, is_pinned, khasra_number, area_acres, polygon_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    current_user["id"],
                    payload.name.strip(),
                    payload.state.strip() or "India",
                    payload.district.strip(),
                    payload.lat,
                    payload.lng,
                    1 if payload.is_pinned else 0,
                    payload.khasra_number.strip(),
                    payload.area_acres,
                    payload.polygon_json,
                    created_at,
                ),
            )
            farm_id = int(cursor.lastrowid)
            row = conn.execute(
                """
                SELECT id, name, state, district, lat, lng, is_pinned,
                       khasra_number, area_acres, polygon_json, created_at
                FROM saved_farms
                WHERE id = ? AND user_id = ?
                """,
                (farm_id, current_user["id"]),
            ).fetchone()
        return {
            "id": row["id"],
            "name": row["name"],
            "state": row["state"],
            "district": row["district"],
            "lat": row["lat"],
            "lng": row["lng"],
            "is_pinned": bool(row["is_pinned"]),
            "khasra_number": row["khasra_number"] or "",
            "area_acres": row["area_acres"],
            "polygon_json": row["polygon_json"],
            "created_at": row["created_at"],
        }

    return {"farm": await asyncio.to_thread(_create_sync)}


@app.delete("/api/user/farms/{farm_id}")
async def delete_user_farm(
    farm_id: int,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    def _delete_sync() -> int:
        with get_db() as conn:
            cursor = conn.execute(
                "DELETE FROM saved_farms WHERE id = ? AND user_id = ?",
                (farm_id, current_user["id"]),
            )
            return int(cursor.rowcount)

    rowcount = await asyncio.to_thread(_delete_sync)
    if rowcount == 0:
        raise HTTPException(status_code=404, detail="Saved farm not found.")
    return {"deleted": True, "id": farm_id}


# ==================== User-Scoped Chat History Sync ====================


@app.get("/api/user/chats")
async def list_user_chats(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    def _list_chats_sync() -> List[Dict[str, Any]]:
        with get_db() as conn:
            sessions = conn.execute(
                """
                SELECT id, title, location_name, language, mode, updated_at
                FROM chat_sessions
                WHERE user_id = ?
                ORDER BY updated_at DESC
                """,
                (current_user["id"],),
            ).fetchall()

            output: List[Dict[str, Any]] = []
            for s in sessions:
                msg_rows = conn.execute(
                    """
                    SELECT id, role, content, thumbnails_json, meta_json, created_at
                    FROM chat_messages
                    WHERE session_id = ?
                    ORDER BY created_at ASC, id ASC
                    """,
                    (s["id"],),
                ).fetchall()
                messages: List[Dict[str, Any]] = []
                for m in msg_rows:
                    thumbs = json.loads(m["thumbnails_json"]) if m["thumbnails_json"] else None
                    meta = json.loads(m["meta_json"]) if m["meta_json"] else None
                    messages.append(
                        {
                            "id": m["id"],
                            "role": m["role"],
                            "content": m["content"],
                            "thumbnails": thumbs,
                            "meta": meta,
                            "created_at": m["created_at"],
                        }
                    )
                output.append(
                    {
                        "id": s["id"],
                        "title": s["title"],
                        "location_name": s["location_name"],
                        "language": s["language"],
                        "mode": s["mode"],
                        "updated_at": s["updated_at"],
                        "messages": messages,
                    }
                )
        return output

    return {"sessions": await asyncio.to_thread(_list_chats_sync)}


@app.post("/api/user/chats")
async def upsert_user_chat(
    payload: SyncChatSessionRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    updated_at = payload.updated_at or utc_now_iso()

    def _upsert_sync() -> None:
        with get_db() as conn:
            existing = conn.execute(
                "SELECT user_id FROM chat_sessions WHERE id = ?",
                (payload.id,),
            ).fetchone()
            if existing and existing["user_id"] != current_user["id"]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You do not have permission to modify this chat session.",
                )

            if existing:
                conn.execute(
                    """
                    UPDATE chat_sessions
                    SET title = ?, location_name = ?, language = ?, mode = ?, updated_at = ?
                    WHERE id = ? AND user_id = ?
                    """,
                    (
                        payload.title.strip(),
                        payload.location_name.strip() or "India",
                        payload.language.strip() or "English",
                        payload.mode,
                        updated_at,
                        payload.id,
                        current_user["id"],
                    ),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO chat_sessions (id, user_id, title, location_name, language, mode, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        payload.id,
                        current_user["id"],
                        payload.title.strip(),
                        payload.location_name.strip() or "India",
                        payload.language.strip() or "English",
                        payload.mode,
                        updated_at,
                    ),
                )

            conn.execute("DELETE FROM chat_messages WHERE session_id = ?", (payload.id,))
            for msg in payload.messages:
                thumbs_json = json.dumps(msg.thumbnails) if msg.thumbnails else None
                meta_json = json.dumps(msg.meta) if msg.meta else None
                conn.execute(
                    """
                    INSERT INTO chat_messages (id, session_id, role, content, thumbnails_json, meta_json, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        msg.id,
                        payload.id,
                        msg.role,
                        msg.content,
                        thumbs_json,
                        meta_json,
                        msg.created_at or updated_at,
                    ),
                )

    await asyncio.to_thread(_upsert_sync)
    return {"saved": True, "id": payload.id, "updated_at": updated_at}


@app.delete("/api/user/chats/{session_id}")
async def delete_user_chat(
    session_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    def _delete_chat_sync() -> int:
        with get_db() as conn:
            cursor = conn.execute(
                "DELETE FROM chat_sessions WHERE id = ? AND user_id = ?",
                (session_id, current_user["id"]),
            )
            return int(cursor.rowcount)

    rowcount = await asyncio.to_thread(_delete_chat_sync)
    if rowcount == 0:
        raise HTTPException(status_code=404, detail="Chat session not found.")
    return {"deleted": True, "id": session_id}


# ==================== 3-Tier All-India Geocoding Proxy ====================

_GEOCODE_CACHE: Dict[str, tuple[float, Any]] = {}
_GEOCODE_CACHE_TTL = 1800.0  # 30 minutes
_GEOCODE_CACHE_MAX = 256


def _geocode_cache_get(key: str) -> Optional[Any]:
    entry = _GEOCODE_CACHE.get(key)
    if not entry:
        return None
    expires_at, value = entry
    if time.monotonic() > expires_at:
        _GEOCODE_CACHE.pop(key, None)
        return None
    return value


def _geocode_cache_set(key: str, value: Any) -> None:
    if len(_GEOCODE_CACHE) >= _GEOCODE_CACHE_MAX:
        _GEOCODE_CACHE.pop(next(iter(_GEOCODE_CACHE)), None)
    _GEOCODE_CACHE[key] = (time.monotonic() + _GEOCODE_CACHE_TTL, value)


@app.get("/api/geocode/search")
async def geocode_search(q: str = Query(..., min_length=1, max_length=120)) -> Dict[str, Any]:
    clean_q = q.strip()
    cache_key = f"search:{clean_q.lower()}"
    cached = _geocode_cache_get(cache_key)
    if cached is not None:
        return cached
    results = await search_india(clean_q)
    payload = {"query": clean_q, "count": len(results), "results": results}
    if results:
        _geocode_cache_set(cache_key, payload)
    return payload


@app.get("/api/geocode/reverse")
async def geocode_reverse(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
) -> Dict[str, Any]:
    cache_key = f"rev:{round(lat, 3)}:{round(lng, 3)}"
    cached = _geocode_cache_get(cache_key)
    if cached is not None:
        return cached
    place = await reverse_geocode_india(lat, lng)
    if place:
        _geocode_cache_set(cache_key, place)
    return place
