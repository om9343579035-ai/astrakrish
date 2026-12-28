import { API_BASE_URL } from './api';

export interface GeocodedPlace {
  name: string;
  displayName: string;
  district?: string;
  state: string;
  countryCode?: string;
  lat: number;
  lon: number;
  type?: string;
  source:
    | 'ASTRAKRISH Geocoder'
    | 'Open-Meteo'
    | 'Photon OSM'
    | 'OpenStreetMap Nominatim'
    | 'BigDataCloud'
    | 'Built-in India Directory'
    | 'Coordinates';
}

export function isCoordinateLabel(label: string): boolean {
  const trimmed = label.trim();
  if (!trimmed) return true;
  if (/^locating/i.test(trimmed)) return true;
  return /^-?\d+(\.\d+)?°?\s*[NS]?\s*,\s*-?\d+(\.\d+)?°?\s*[EW]?$/i.test(trimmed);
}

export const POPULAR_INDIA_LOCATIONS: GeocodedPlace[] = [
  {
    name: 'Bhopal',
    displayName: 'Bhopal, Madhya Pradesh, India',
    district: 'Bhopal',
    state: 'Madhya Pradesh',
    lat: 23.2599,
    lon: 77.4126,
    source: 'Built-in India Directory',
  },
  {
    name: 'Gwalior',
    displayName: 'Gwalior, Madhya Pradesh, India',
    district: 'Gwalior',
    state: 'Madhya Pradesh',
    lat: 26.2183,
    lon: 78.1828,
    source: 'Built-in India Directory',
  },
  {
    name: 'Indore',
    displayName: 'Indore, Madhya Pradesh, India',
    district: 'Indore',
    state: 'Madhya Pradesh',
    lat: 22.7196,
    lon: 75.8577,
    source: 'Built-in India Directory',
  },
  {
    name: 'Ludhiana',
    displayName: 'Ludhiana, Punjab, India',
    district: 'Ludhiana',
    state: 'Punjab',
    lat: 30.901,
    lon: 75.8573,
    source: 'Built-in India Directory',
  },
  {
    name: 'Nashik',
    displayName: 'Nashik, Maharashtra, India',
    district: 'Nashik',
    state: 'Maharashtra',
    lat: 19.9975,
    lon: 73.7898,
    source: 'Built-in India Directory',
  },
  {
    name: 'Narmadapuram (Tawa Pilot)',
    displayName: 'Tawa–Sehore Pilot Command Area, Madhya Pradesh',
    district: 'Narmadapuram',
    state: 'Madhya Pradesh',
    lat: 22.742,
    lon: 77.528,
    source: 'Built-in India Directory',
  },
];

const EXTRA_INDIA_FALLBACK: GeocodedPlace[] = [
  ...POPULAR_INDIA_LOCATIONS,
  { name: 'Sehore', displayName: 'Sehore, Madhya Pradesh, India', state: 'Madhya Pradesh', lat: 23.203, lon: 77.0844, source: 'Built-in India Directory' },
  { name: 'Jabalpur', displayName: 'Jabalpur, Madhya Pradesh, India', state: 'Madhya Pradesh', lat: 23.1815, lon: 79.9864, source: 'Built-in India Directory' },
  { name: 'Ujjain', displayName: 'Ujjain, Madhya Pradesh, India', state: 'Madhya Pradesh', lat: 23.1765, lon: 75.7885, source: 'Built-in India Directory' },
  { name: 'Marwahi', displayName: 'Marwahi, Gaurela-Pendra-Marwahi, Chhattisgarh, India', district: 'Gaurela-Pendra-Marwahi', state: 'Chhattisgarh', lat: 23.0218, lon: 81.9992, source: 'Built-in India Directory' },
  { name: 'Jaipur', displayName: 'Jaipur, Rajasthan, India', state: 'Rajasthan', lat: 26.9124, lon: 75.7873, source: 'Built-in India Directory' },
  { name: 'Lucknow', displayName: 'Lucknow, Uttar Pradesh, India', state: 'Uttar Pradesh', lat: 26.8467, lon: 80.9462, source: 'Built-in India Directory' },
  { name: 'Varanasi', displayName: 'Varanasi, Uttar Pradesh, India', state: 'Uttar Pradesh', lat: 25.3176, lon: 82.9739, source: 'Built-in India Directory' },
  { name: 'Patna', displayName: 'Patna, Bihar, India', state: 'Bihar', lat: 25.5941, lon: 85.1376, source: 'Built-in India Directory' },
  { name: 'Nagpur', displayName: 'Nagpur, Maharashtra, India', state: 'Maharashtra', lat: 21.1458, lon: 79.0882, source: 'Built-in India Directory' },
  { name: 'Pune', displayName: 'Pune, Maharashtra, India', state: 'Maharashtra', lat: 18.5204, lon: 73.8567, source: 'Built-in India Directory' },
  { name: 'Ahmedabad', displayName: 'Ahmedabad, Gujarat, India', state: 'Gujarat', lat: 23.0225, lon: 72.5714, source: 'Built-in India Directory' },
  { name: 'Hyderabad', displayName: 'Hyderabad, Telangana, India', state: 'Telangana', lat: 17.385, lon: 78.4867, source: 'Built-in India Directory' },
  { name: 'Bengaluru', displayName: 'Bengaluru, Karnataka, India', state: 'Karnataka', lat: 12.9716, lon: 77.5946, source: 'Built-in India Directory' },
  { name: 'Chennai', displayName: 'Chennai, Tamil Nadu, India', state: 'Tamil Nadu', lat: 13.0827, lon: 80.2707, source: 'Built-in India Directory' },
  { name: 'Kolkata', displayName: 'Kolkata, West Bengal, India', state: 'West Bengal', lat: 22.5726, lon: 88.3639, source: 'Built-in India Directory' },
  { name: 'Raipur', displayName: 'Raipur, Chhattisgarh, India', state: 'Chhattisgarh', lat: 21.2514, lon: 81.6296, source: 'Built-in India Directory' },
  { name: 'New Delhi', displayName: 'New Delhi, Delhi, India', state: 'Delhi', lat: 28.6139, lon: 77.209, source: 'Built-in India Directory' },
];

interface BackendSearchItem {
  name: string;
  displayName: string;
  district?: string;
  state: string;
  lat: number;
  lng: number;
  type?: string;
  source?: string;
}

interface BackendReverseResponse {
  name: string;
  displayName: string;
  district?: string;
  state: string;
  country_code?: string;
  lat: number;
  lng: number;
  source?: string;
}

interface BigDataCloudResponse {
  locality?: string;
  city?: string;
  principalSubdivision?: string;
  countryName?: string;
  countryCode?: string;
  localityInfo?: {
    administrative?: Array<{ name?: string; description?: string; adminLevel?: number }>;
  };
}

const PHONETIC_RULES: Array<[string, string]> = [
  ['dh', 'rh'],
  ['rh', 'dh'],
  ['ee', 'i'],
  ['oo', 'u'],
  ['ph', 'f'],
  ['f', 'ph'],
  ['v', 'w'],
  ['w', 'v'],
];

function generatePhoneticVariants(query: string, maxVariants = 4): string[] {
  const lower = query.trim().toLowerCase();
  if (lower.length < 3 || /^\d{6}$/.test(lower)) return [];
  const seen = new Set<string>([lower]);
  const variants: string[] = [];
  for (const [src, dst] of PHONETIC_RULES) {
    if (lower.includes(src)) {
      const cand = lower.replaceAll(src, dst);
      if (!seen.has(cand)) {
        seen.add(cand);
        variants.push(cand);
        if (variants.length >= maxVariants) return variants;
      }
    }
  }
  const norm = lower.replaceAll('ee', 'i').replaceAll('oo', 'u');
  if (!seen.has(norm) && variants.length < maxVariants) {
    variants.push(norm);
  }
  return variants;
}

export async function searchIndiaLocations(query: string): Promise<GeocodedPlace[]> {
  const trimmed = query.trim();
  if (!trimmed) return POPULAR_INDIA_LOCATIONS;

  // 1. Primary: Backend 3-tier All-India geocoding proxy (Pincode + Open-Meteo + Photon + Nominatim)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const res = await fetch(
      `${API_BASE_URL}/api/geocode/search?q=${encodeURIComponent(trimmed)}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as { results?: BackendSearchItem[] };
      if (Array.isArray(data.results)) {
        return data.results.map((item) => ({
          name: item.name,
          displayName: item.displayName,
          district: item.district ?? '',
          state: item.state || 'India',
          countryCode: 'in',
          lat: Number(item.lat),
          lon: Number(item.lng),
          type: item.type,
          source: 'ASTRAKRISH Geocoder',
        }));
      }
    }
  } catch {
    // Fall through to client-side fallback when backend is offline
  }

  // 2. Client-side fallback: Open-Meteo Geocoding API (IN) with phonetic retry on 0 results
  const fetchOpenMeteoIndian = async (term: string): Promise<GeocodedPlace[]> => {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(term)}&count=8&language=en&format=json`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        name: string;
        admin1?: string;
        admin2?: string;
        country_code?: string;
        latitude: number;
        longitude: number;
      }>;
    };
    const indian = (data.results ?? []).filter(
      (item) => (item.country_code || '').toUpperCase() === 'IN'
    );
    return indian.slice(0, 6).map((item) => ({
      name: item.name,
      displayName: [item.name, item.admin2, item.admin1, 'India'].filter(Boolean).join(', '),
      district: item.admin2 ?? '',
      state: item.admin1 ?? 'India',
      lat: item.latitude,
      lon: item.longitude,
      source: 'Open-Meteo' as const,
    }));
  };

  try {
    const primary = await fetchOpenMeteoIndian(trimmed);
    if (primary.length > 0) return primary;

    for (const variant of generatePhoneticVariants(trimmed)) {
      const retry = await fetchOpenMeteoIndian(variant);
      if (retry.length > 0) return retry;
    }
  } catch {
    // Fall through to built-in list
  }

  const candidateTerms = [trimmed.toLowerCase(), ...generatePhoneticVariants(trimmed)];
  return EXTRA_INDIA_FALLBACK.filter((loc) =>
    candidateTerms.some(
      (term) =>
        loc.name.toLowerCase().includes(term) ||
        loc.displayName.toLowerCase().includes(term) ||
        loc.state.toLowerCase().includes(term)
    )
  );
}

export async function reverseGeocodeIndia(lat: number, lon: number): Promise<GeocodedPlace> {
  // 1. Primary: Backend reverse geocode proxy (BigDataCloud + Nominatim + 30m cache)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const res = await fetch(
      `${API_BASE_URL}/api/geocode/reverse?lat=${lat.toFixed(5)}&lng=${lon.toFixed(5)}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as BackendReverseResponse;
      if (data) {
        const cc = (data.country_code ?? '').toLowerCase();
        return {
          name: data.name || `${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E`,
          displayName: data.displayName || `${data.name}, ${data.state}, India`,
          district: data.district ?? '',
          state: data.state || '',
          countryCode: cc,
          lat: Number(data.lat ?? lat),
          lon: Number(data.lng ?? lon),
          source: 'ASTRAKRISH Geocoder',
        };
      }
    }
  } catch {
    // Fall through to client-side BigDataCloud
  }

  // 2. Client-side fallback: BigDataCloud
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(5)}&longitude=${lon.toFixed(5)}&localityLanguage=en`
    );
    if (res.ok) {
      const data = (await res.json()) as BigDataCloudResponse;
      const adminList = data.localityInfo?.administrative ?? [];
      const district =
        adminList.find((a) => (a.description || '').toLowerCase().includes('district'))?.name ?? '';
      const name =
        data.locality?.trim() ||
        data.city?.trim() ||
        district.trim() ||
        data.principalSubdivision?.trim() ||
        '';
      const state = data.principalSubdivision?.trim() || 'India';
      const cc = (data.countryCode ?? '').trim().toLowerCase();
      if (cc !== 'in') {
        return {
          name: name || 'Outside India',
          displayName: data.countryName || 'Outside Indian land boundary',
          district,
          state,
          countryCode: cc,
          lat,
          lon,
          source: 'BigDataCloud',
        };
      }
      if (name && !isCoordinateLabel(name)) {
        return {
          name,
          displayName: [name, district, state, 'India'].filter(Boolean).join(', '),
          district,
          state,
          countryCode: 'in',
          lat,
          lon,
          source: 'BigDataCloud',
        };
      }
    }
  } catch {
    // Last resort coordinate fallback
  }

  return {
    name: `${lat.toFixed(3)}°N, ${lon.toFixed(3)}°E`,
    displayName: 'Unresolved coordinate',
    state: '',
    countryCode: '',
    lat,
    lon,
    source: 'Coordinates',
  };
}
