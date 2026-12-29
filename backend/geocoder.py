"""
ASTRAKRISH 3-Tier All-India Geocoding Proxy with 30-Minute In-Memory TTL Cache.
Resolves Indian pincodes, villages, tehsils, blocks, districts, and cities reliably.
"""

from __future__ import annotations

import asyncio
import math
import re
import time
import unicodedata
from typing import Any, Dict, List, Optional, Tuple

import httpx


def _clean_latin_diacritics(text: str) -> str:
    """Normalize Latin macrons/accents (e.g. 'Sītāmarhi' -> 'Sitamarhi') without touching Indic scripts."""
    if not text or re.search(r"[\u0900-\u0D7F]", text):
        return text
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")

USER_AGENT = "ASTRAKRISH-EO-Platform/1.0"
CACHE_TTL_SECONDS = 30 * 60  # 30 minutes
PINCODE_PATTERN = re.compile(r"^\d{6}$")

# Simple in-memory TTL caches
_search_cache: Dict[str, Tuple[float, List[Dict[str, Any]]]] = {}
_reverse_cache: Dict[str, Tuple[float, Dict[str, Any]]] = {}


def _get_cached_search(key: str) -> Optional[List[Dict[str, Any]]]:
    entry = _search_cache.get(key)
    if not entry:
        return None
    expires_at, data = entry
    if time.monotonic() > expires_at:
        _search_cache.pop(key, None)
        return None
    return data


MAX_CACHE_ENTRIES = 256


def _set_cached_search(key: str, data: List[Dict[str, Any]]) -> None:
    now = time.monotonic()
    if len(_search_cache) >= MAX_CACHE_ENTRIES:
        stale = [k for k, (exp, _) in _search_cache.items() if now > exp]
        for k in stale:
            _search_cache.pop(k, None)
    if len(_search_cache) >= MAX_CACHE_ENTRIES:
        oldest_key = min(_search_cache.items(), key=lambda kv: kv[1][0])[0]
        _search_cache.pop(oldest_key, None)
    _search_cache[key] = (now + CACHE_TTL_SECONDS, data)


def _get_cached_reverse(key: str) -> Optional[Dict[str, Any]]:
    entry = _reverse_cache.get(key)
    if not entry:
        return None
    expires_at, data = entry
    if time.monotonic() > expires_at:
        _reverse_cache.pop(key, None)
        return None
    return data


def _set_cached_reverse(key: str, data: Dict[str, Any]) -> None:
    now = time.monotonic()
    if len(_reverse_cache) >= MAX_CACHE_ENTRIES:
        stale = [k for k, (exp, _) in _reverse_cache.items() if now > exp]
        for k in stale:
            _reverse_cache.pop(k, None)
    if len(_reverse_cache) >= MAX_CACHE_ENTRIES:
        oldest_key = min(_reverse_cache.items(), key=lambda kv: kv[1][0])[0]
        _reverse_cache.pop(oldest_key, None)
    _reverse_cache[key] = (now + CACHE_TTL_SECONDS, data)


def _is_within_india(lat: float, lng: float) -> bool:
    return 6.4 <= lat <= 37.6 and 68.0 <= lng <= 97.6


def _deduplicate_places(items: List[Dict[str, Any]], max_results: int = 6) -> List[Dict[str, Any]]:
    """Deduplicate nearby places (~2 km threshold) preserving priority order."""
    unique: List[Dict[str, Any]] = []
    for cand in items:
        lat = cand.get("lat")
        lng = cand.get("lng")
        if lat is None or lng is None:
            continue
        if not _is_within_india(lat, lng):
            continue
        is_dup = False
        for existing in unique:
            if (
                math.hypot(lat - existing["lat"], lng - existing["lng"]) < 0.02
                and existing["name"].strip().lower() == cand["name"].strip().lower()
            ):
                is_dup = True
                break
            if math.hypot(lat - existing["lat"], lng - existing["lng"]) < 0.012:
                is_dup = True
                break
        if not is_dup:
            unique.append(cand)
        if len(unique) >= max_results:
            break
    return unique


async def _fetch_open_meteo(client: httpx.AsyncClient, query: str) -> List[Dict[str, Any]]:
    url = "https://geocoding-api.open-meteo.com/v1/search"
    params = {
        "name": query,
        "count": 10,
        "language": "en",
        "format": "json",
    }
    try:
        res = await client.get(url, params=params)
        if res.status_code != 200:
            return []
        payload = res.json()
        raw_results = payload.get("results") or []
        results: List[Dict[str, Any]] = []
        for item in raw_results:
            if str(item.get("country_code") or "").upper() != "IN":
                continue
            name = _clean_latin_diacritics(str(item.get("name") or "").strip())
            state = _clean_latin_diacritics(str(item.get("admin1") or "India").strip())
            district = _clean_latin_diacritics(str(item.get("admin2") or item.get("admin3") or "").strip())
            lat = float(item["latitude"])
            lng = float(item["longitude"])
            display_parts = [p for p in [name, district, state, "India"] if p]
            results.append(
                {
                    "name": name,
                    "displayName": ", ".join(dict.fromkeys(display_parts)),
                    "district": district,
                    "state": state,
                    "lat": round(lat, 5),
                    "lng": round(lng, 5),
                    "type": str(item.get("feature_code") or "place"),
                    "source": "Open-Meteo",
                }
            )
        return results
    except Exception:
        return []


async def _fetch_photon(client: httpx.AsyncClient, query: str) -> List[Dict[str, Any]]:
    url = "https://photon.komoot.io/api/"
    params = {
        "q": query,
        "limit": 8,
        "bbox": "68.1,6.5,97.4,37.1",
        "lang": "en",
    }
    try:
        res = await client.get(url, params=params)
        if res.status_code != 200:
            return []
        payload = res.json()
        features = payload.get("features") or []
        results: List[Dict[str, Any]] = []
        for feat in features:
            props = feat.get("properties") or {}
            coords = (feat.get("geometry") or {}).get("coordinates") or []
            if len(coords) < 2:
                continue
            country_code = str(props.get("countrycode") or "").upper()
            country = str(props.get("country") or "").lower()
            if country_code and country_code != "IN":
                continue
            if not country_code and country and "india" not in country:
                continue
            lng = float(coords[0])
            lat = float(coords[1])
            name = str(props.get("name") or props.get("city") or "").strip()
            if not name:
                continue
            district = str(props.get("county") or props.get("district") or props.get("city") or "").strip()
            state = str(props.get("state") or "India").strip()
            display_parts = [p for p in [name, district, state, "India"] if p]
            results.append(
                {
                    "name": name,
                    "displayName": ", ".join(dict.fromkeys(display_parts)),
                    "district": district,
                    "state": state,
                    "lat": round(lat, 5),
                    "lng": round(lng, 5),
                    "type": str(props.get("osm_value") or props.get("type") or "place"),
                    "source": "Photon OSM",
                }
            )
        return results
    except Exception:
        return []


async def _fetch_nominatim(client: httpx.AsyncClient, query: str) -> List[Dict[str, Any]]:
    url = "https://nominatim.openstreetmap.org/search"
    params = {
        "q": query,
        "countrycodes": "in",
        "format": "jsonv2",
        "addressdetails": 1,
        "limit": 6,
    }
    try:
        res = await client.get(url, params=params, headers={"Accept-Language": "en"})
        if res.status_code != 200:
            return []
        raw_results = res.json()
        if not isinstance(raw_results, list):
            return []
        results: List[Dict[str, Any]] = []
        for item in raw_results:
            addr = item.get("address") or {}
            name = str(
                item.get("name")
                or addr.get("village")
                or addr.get("town")
                or addr.get("city")
                or addr.get("county")
                or str(item.get("display_name") or "").split(",")[0]
            ).strip()
            district = str(addr.get("state_district") or addr.get("county") or "").strip()
            state = str(addr.get("state") or "India").strip()
            results.append(
                {
                    "name": name,
                    "displayName": str(item.get("display_name") or name),
                    "district": district,
                    "state": state,
                    "lat": round(float(item["lat"]), 5),
                    "lng": round(float(item["lon"]), 5),
                    "type": str(item.get("type") or "place"),
                    "source": "Nominatim",
                }
            )
        return results
    except Exception:
        return []


async def _resolve_indian_pincode(client: httpx.AsyncClient, pincode: str) -> Optional[Dict[str, str]]:
    """Resolve 6-digit Indian pincode via India Post API."""
    url = f"https://api.postalpincode.in/pincode/{pincode}"
    try:
        res = await client.get(url)
        if res.status_code != 200:
            return None
        payload = res.json()
        if not isinstance(payload, list) or not payload:
            return None
        first = payload[0]
        if first.get("Status") != "Success":
            return None
        offices = first.get("PostOffice") or []
        if not offices:
            return None
        po = offices[0]
        return {
            "office": str(po.get("Name") or "").strip(),
            "block": str(po.get("Block") or "").strip(),
            "district": str(po.get("District") or "").strip(),
            "state": str(po.get("State") or "India").strip(),
        }
    except Exception:
        return None


INDIAN_STATE_NAMES = [
    "andhra pradesh",
    "arunachal pradesh",
    "assam",
    "bihar",
    "chhattisgarh",
    "goa",
    "gujarat",
    "haryana",
    "himachal pradesh",
    "jharkhand",
    "karnataka",
    "kerala",
    "madhya pradesh",
    "maharashtra",
    "manipur",
    "meghalaya",
    "mizoram",
    "nagaland",
    "odisha",
    "orissa",
    "punjab",
    "rajasthan",
    "sikkim",
    "tamil nadu",
    "telangana",
    "tripura",
    "uttar pradesh",
    "uttarakhand",
    "west bengal",
    "delhi",
    "jammu and kashmir",
    "ladakh",
    "puducherry",
    "chandigarh",
]


def _extract_requested_state(query: str) -> tuple[str, Optional[str]]:
    """If query includes an explicit Indian state name (e.g. 'durgapur bihar'), return (place_q, state_name)."""
    lower = re.sub(r"[,]+", " ", query.lower()).strip()
    for state in sorted(INDIAN_STATE_NAMES, key=len, reverse=True):
        pattern = rf"\b{re.escape(state)}\b"
        if re.search(pattern, lower):
            stripped = re.sub(pattern, "", lower).strip(" ,-")
            if stripped:
                return stripped, state
    return query.strip(), None


_PHONETIC_RULES: List[Tuple[str, str]] = [
    ("dh", "rh"),
    ("rh", "dh"),
    ("ee", "i"),
    ("oo", "u"),
    ("ph", "f"),
    ("f", "ph"),
    ("v", "w"),
    ("w", "v"),
]


def _generate_phonetic_variants(query: str, max_variants: int = 4) -> List[str]:
    """Generate common Indian phonetic spelling variants (e.g. sitamadhi -> sitamarhi)."""
    lower = query.strip().lower()
    if len(lower) < 3 or PINCODE_PATTERN.match(lower):
        return []
    seen = {lower}
    variants: List[str] = []
    for src, dst in _PHONETIC_RULES:
        if src in lower:
            cand = lower.replace(src, dst)
            if cand not in seen:
                seen.add(cand)
                variants.append(cand)
                if len(variants) >= max_variants:
                    return variants
    norm = lower.replace("ee", "i").replace("oo", "u")
    if norm not in seen and len(variants) < max_variants:
        variants.append(norm)
    return variants


def _matches_state(item: Dict[str, Any], target_state: str) -> bool:
    item_state = str(item.get("state") or "").lower()
    display = str(item.get("displayName") or "").lower()
    if target_state == "orissa":
        return "odisha" in item_state or "orissa" in item_state or "odisha" in display
    return target_state in item_state or target_state in display


async def search_india(query: str) -> List[Dict[str, Any]]:
    """Search Indian villages, tehsils, blocks, cities, and 6-digit pincodes."""
    cleaned = query.strip()
    if not cleaned:
        return []

    cache_key = cleaned.lower()
    cached = _get_cached_search(cache_key)
    if cached is not None:
        return cached

    headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    timeout = httpx.Timeout(8.0, connect=4.0)

    async with httpx.AsyncClient(headers=headers, timeout=timeout, follow_redirects=True) as client:
        pincode_meta: Optional[Dict[str, str]] = None
        effective_query, requested_state = _extract_requested_state(cleaned)

        if PINCODE_PATTERN.match(cleaned):
            pincode_meta = await _resolve_indian_pincode(client, cleaned)
            if pincode_meta:
                effective_query = (
                    pincode_meta["office"]
                    or pincode_meta["block"]
                    or pincode_meta["district"]
                    or cleaned
                )

        # Query Tier 1 (Open-Meteo) & Tier 2 (Photon) in parallel for speed & rural village recall
        om_res, ph_res = await asyncio.gather(
            _fetch_open_meteo(client, effective_query),
            _fetch_photon(client, cleaned if requested_state else effective_query),
        )
        combined = [*om_res, *ph_res]

        # If state was explicitly requested, also query Nominatim with full string for better village/state recall
        if requested_state:
            nom_state = await _fetch_nominatim(client, cleaned)
            combined.extend(nom_state)

        # If pincode search yielded sparse hits for the Post Office name, broaden to District + State
        if pincode_meta and len(combined) < 2 and pincode_meta["district"]:
            fallback_q = f"{pincode_meta['district']} {pincode_meta['state']}".strip()
            om_dist, ph_dist = await asyncio.gather(
                _fetch_open_meteo(client, fallback_q),
                _fetch_photon(client, fallback_q),
            )
            combined.extend([*om_dist, *ph_dist])

        # Tier 3 (Nominatim) fallback if results are still empty/sparse
        if len(combined) < 2 and not requested_state:
            nom_res = await _fetch_nominatim(client, effective_query)
            combined.extend(nom_res)

        if requested_state:
            # Strictly filter to matches inside the requested state (never silently return another state's city!)
            state_matches = [item for item in combined if _matches_state(item, requested_state)]
            deduped = _deduplicate_places(state_matches, max_results=6)
        else:
            deduped = _deduplicate_places(combined, max_results=6)

        # Phonetic/fuzzy retry ONLY when primary search returned 0 results (e.g. sitamadhi -> sitamarhi)
        if not deduped and not pincode_meta:
            for variant in _generate_phonetic_variants(effective_query):
                var_om, var_ph = await asyncio.gather(
                    _fetch_open_meteo(client, variant),
                    _fetch_photon(
                        client, f"{variant} {requested_state}".strip() if requested_state else variant
                    ),
                )
                var_combined = [*var_om, *var_ph]
                if not var_combined:
                    var_nom = await _fetch_nominatim(
                        client, f"{variant} {requested_state}".strip() if requested_state else variant
                    )
                    var_combined.extend(var_nom)
                if requested_state:
                    var_combined = [i for i in var_combined if _matches_state(i, requested_state)]
                var_deduped = _deduplicate_places(var_combined, max_results=6)
                if var_deduped:
                    deduped = var_deduped
                    break

        # Enrich pincode matches with exact Post Office / District / State metadata
        if pincode_meta and deduped:
            for item in deduped:
                if not item.get("district") and pincode_meta["district"]:
                    item["district"] = pincode_meta["district"]
                if pincode_meta["state"] and item.get("state") in ("", "India"):
                    item["state"] = pincode_meta["state"]
                if item is deduped[0] and pincode_meta["office"]:
                    item["displayName"] = (
                        f"{pincode_meta['office']} ({cleaned}), "
                        f"{pincode_meta['district']}, {pincode_meta['state']}, India"
                    )
                    item["name"] = f"{pincode_meta['office']} ({cleaned})"

    _set_cached_search(cache_key, deduped)
    return deduped


async def reverse_geocode_india(lat: float, lng: float) -> Dict[str, Any]:
    """Reverse-geocode any lat/lng in India using BigDataCloud + Nominatim fallback."""
    cache_key = f"{lat:.3f},{lng:.3f}"
    cached = _get_cached_reverse(cache_key)
    if cached is not None:
        return cached

    headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    timeout = httpx.Timeout(8.0, connect=4.0)

    result: Optional[Dict[str, Any]] = None

    async with httpx.AsyncClient(headers=headers, timeout=timeout, follow_redirects=True) as client:
        # 1. Primary: BigDataCloud free client-side reverse geocode API
        try:
            bdc_res = await client.get(
                "https://api.bigdatacloud.net/data/reverse-geocode-client",
                params={
                    "latitude": round(lat, 5),
                    "longitude": round(lng, 5),
                    "localityLanguage": "en",
                },
            )
            if bdc_res.status_code == 200:
                data = bdc_res.json()
                admin_list = (data.get("localityInfo") or {}).get("administrative") or []
                district = ""
                for adm in admin_list:
                    level = adm.get("adminLevel") or 0
                    desc = str(adm.get("description") or "").lower()
                    if "district" in desc or level in (5, 6):
                        district = str(adm.get("name") or "").strip()
                        if "district" in desc:
                            break
                name = (
                    str(data.get("locality") or "").strip()
                    or str(data.get("city") or "").strip()
                    or district
                    or str(data.get("principalSubdivision") or "").strip()
                )
                state = str(data.get("principalSubdivision") or "India").strip()
                country_code = str(data.get("countryCode") or "").strip().lower()
                if country_code and country_code != "in":
                    result = {
                        "name": name or "Outside India",
                        "displayName": str(data.get("countryName") or "Outside India"),
                        "district": district,
                        "state": state,
                        "country_code": country_code,
                        "lat": round(lat, 5),
                        "lng": round(lng, 5),
                        "source": "BigDataCloud",
                    }
                elif not country_code:
                    # Ocean / non-sovereign waters return empty countryCode
                    result = {
                        "name": "Water / Outside India",
                        "displayName": "Outside Indian land boundary",
                        "district": "",
                        "state": "",
                        "country_code": "",
                        "lat": round(lat, 5),
                        "lng": round(lng, 5),
                        "source": "BigDataCloud",
                    }
                elif name:
                    display_parts = [p for p in [name, district, state, "India"] if p]
                    result = {
                        "name": name,
                        "displayName": ", ".join(dict.fromkeys(display_parts)),
                        "district": district,
                        "state": state,
                        "country_code": "in",
                        "lat": round(lat, 5),
                        "lng": round(lng, 5),
                        "source": "BigDataCloud",
                    }
        except Exception:
            pass

        # 2. Fallback: OpenStreetMap Nominatim (zoom=14)
        if not result:
            try:
                nom_res = await client.get(
                    "https://nominatim.openstreetmap.org/reverse",
                    params={
                        "format": "jsonv2",
                        "addressdetails": 1,
                        "zoom": 14,
                        "lat": round(lat, 5),
                        "lon": round(lng, 5),
                    },
                    headers={"Accept-Language": "en"},
                )
                if nom_res.status_code == 200:
                    data = nom_res.json()
                    addr = data.get("address") or {}
                    name = str(
                        data.get("name")
                        or addr.get("village")
                        or addr.get("town")
                        or addr.get("suburb")
                        or addr.get("city")
                        or addr.get("county")
                        or addr.get("state_district")
                        or ""
                    ).strip()
                    district = str(addr.get("state_district") or addr.get("county") or "").strip()
                    state = str(addr.get("state") or "India").strip()
                    country_code = str(addr.get("country_code") or "").strip().lower()
                    if country_code != "in":
                        result = {
                            "name": name or "Outside India",
                            "displayName": str(data.get("display_name") or "Outside India"),
                            "district": district,
                            "state": state,
                            "country_code": country_code,
                            "lat": round(lat, 5),
                            "lng": round(lng, 5),
                            "source": "Nominatim",
                        }
                    elif name:
                        result = {
                            "name": name,
                            "displayName": str(data.get("display_name") or f"{name}, {state}, India"),
                            "district": district,
                            "state": state,
                            "country_code": "in",
                            "lat": round(lat, 5),
                            "lng": round(lng, 5),
                            "source": "Nominatim",
                        }
            except Exception:
                pass

    if not result:
        result = {
            "name": f"{lat:.3f}°N, {lng:.3f}°E",
            "displayName": "Unresolved coordinate",
            "district": "",
            "state": "",
            "country_code": "",
            "lat": round(lat, 5),
            "lng": round(lng, 5),
            "source": "Coordinates",
        }
    else:
        _set_cached_reverse(cache_key, result)

    return result
