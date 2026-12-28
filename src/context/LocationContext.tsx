import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';
import { PILOT_FIELDS } from '../data/pilotFields';
import { isCoordinateLabel } from '../services/geocodeService';
import { farmsApi } from '../services/api';
import { useAuth } from './AuthContext';

export interface SharedLocationContext {
  name: string;
  state: string;
  district?: string;
  lat: number;
  lon: number;
  temperatureC?: number;
  humidityPct?: number;
  condition?: string;
  rainProb48h?: number;
  rain8dMm?: number;
  deficit8dMm?: number;
  etc8dMm?: number;
  pEff8dMm?: number;
  netDeficit8dMm?: number;
  netVolumeM3PerHa?: number;
  drawnAreaHa?: number;
  ndvi?: number;
  smi?: number;
}

export interface RecentLocationItem {
  id: string;
  backendId?: number;
  name: string;
  state: string;
  district?: string;
  lat: number;
  lng: number;
  pinned?: boolean;
  khasra_number?: string;
  area_acres?: number | null;
  polygon_json?: string | null;
  savedAt: string;
}

interface LocationContextValue {
  location: SharedLocationContext;
  updateLocation: (next: SharedLocationContext) => void;
  recentSearches: RecentLocationItem[];
  addRecentSearch: (
    item: Omit<RecentLocationItem, 'id' | 'savedAt' | 'pinned' | 'backendId'>
  ) => void;
  removeRecentSearch: (id: string) => void;
  clearRecentSearches: () => void;
  togglePinFarm: (
    item: Omit<RecentLocationItem, 'id' | 'savedAt' | 'pinned' | 'backendId'>
  ) => void;
  saveKhasraPlot: (item: {
    name: string;
    state: string;
    district?: string;
    lat: number;
    lng: number;
    khasra_number: string;
    area_acres: number | null;
    polygon_json: string | null;
  }) => void;
  isPinnedLocation: (lat: number, lng: number) => boolean;
}

const DEFAULT_LOCATION: SharedLocationContext = {
  name: PILOT_FIELDS[0].name,
  state: 'Madhya Pradesh',
  district: 'Narmadapuram',
  lat: PILOT_FIELDS[0].center[0],
  lon: PILOT_FIELDS[0].center[1],
  ndvi: PILOT_FIELDS[0].ndvi,
  smi: PILOT_FIELDS[0].smi,
};

const ACTIVE_STORAGE_KEY = 'astrakrish_active_location';
const RECENT_STORAGE_KEY = 'astrakrish_recent_searches_v1';
const MAX_RECENT_UNPINNED = 6;

function makeLocationId(lat: number, lng: number): string {
  return `${lat.toFixed(3)}_${lng.toFixed(3)}`;
}

function sameCoords(aLat: number, aLng: number, bLat: number, bLng: number): boolean {
  return Math.abs(aLat - bLat) < 0.005 && Math.abs(aLng - bLng) < 0.005;
}

function normalizeLocationName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/,\s*india$/i, '');
}

function isSameRecentPlace(
  a: Pick<RecentLocationItem, 'name' | 'lat' | 'lng'>,
  b: Pick<RecentLocationItem, 'name' | 'lat' | 'lng'>
): boolean {
  return (
    normalizeLocationName(a.name) === normalizeLocationName(b.name) ||
    sameCoords(a.lat, a.lng, b.lat, b.lng)
  );
}

function sortRecent(items: RecentLocationItem[]): RecentLocationItem[] {
  // Strictly deduplicate by normalized location name (and coordinates), keeping pinned copy first
  const ordered = [...items.filter((i) => i.pinned), ...items.filter((i) => !i.pinned)];
  const deduped: RecentLocationItem[] = [];
  for (const item of ordered) {
    if (!deduped.some((existing) => isSameRecentPlace(existing, item))) {
      deduped.push(item);
    }
  }
  const pinned = deduped.filter((item) => item.pinned);
  const regular = deduped.filter((item) => !item.pinned).slice(0, MAX_RECENT_UNPINNED);
  return [...pinned, ...regular];
}

function readInitialLocation(): SharedLocationContext {
  if (typeof window === 'undefined') return DEFAULT_LOCATION;
  try {
    const raw = window.localStorage.getItem(ACTIVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SharedLocationContext;
      if (parsed && typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
        return parsed;
      }
    }
  } catch {
    // Ignore storage issues
  }
  return DEFAULT_LOCATION;
}

function readInitialRecent(): RecentLocationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentLocationItem[];
    if (Array.isArray(parsed)) {
      return sortRecent(
        parsed.filter(
          (item) =>
            item &&
            typeof item.name === 'string' &&
            typeof item.lat === 'number' &&
            typeof item.lng === 'number' &&
            (item.pinned || !isCoordinateLabel(item.name))
        )
      );
    }
  } catch {
    // Ignore storage issues
  }
  return [];
}

function persistRecent(items: RecentLocationItem[]) {
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage issues
  }
}

const LocationContext = createContext<LocationContextValue | undefined>(undefined);

export function LocationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, token } = useAuth();
  const [location, setLocation] = useState<SharedLocationContext>(readInitialLocation);
  const [recentSearches, setRecentSearches] = useState<RecentLocationItem[]>(readInitialRecent);

  // When authenticated, load saved/pinned farms from SQLite backend
  useEffect(() => {
    if (!isAuthenticated || !token) return;
    let cancelled = false;
    void farmsApi
      .list(token)
      .then(({ farms }) => {
        if (cancelled) return;
        const synced: RecentLocationItem[] = farms.map((f) => ({
          id: `db-${f.id}`,
          backendId: f.id,
          name: f.name,
          state: f.state,
          district: f.district,
          lat: f.lat,
          lng: f.lng,
          pinned: f.is_pinned,
          khasra_number: f.khasra_number || '',
          area_acres: f.area_acres ?? null,
          polygon_json: f.polygon_json ?? null,
          savedAt: f.created_at,
        }));
        setRecentSearches((prev) => {
          const merged: RecentLocationItem[] = [...synced];
          for (const localItem of prev) {
            if (
              !isCoordinateLabel(localItem.name) &&
              !merged.some((m) => isSameRecentPlace(m, localItem))
            ) {
              merged.push(localItem);
            }
          }
          const next = sortRecent(merged);
          persistRecent(next);
          return next;
        });
      })
      .catch(() => {
        // Keep localStorage items if backend unreachable
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token]);

  const updateLocation = useCallback((next: SharedLocationContext) => {
    setLocation(next);
    try {
      window.localStorage.setItem(ACTIVE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage issues
    }
  }, []);

  const addRecentSearch = useCallback(
    (item: Omit<RecentLocationItem, 'id' | 'savedAt' | 'pinned' | 'backendId'>) => {
      const cleanName = item.name.trim();
      if (!cleanName || isCoordinateLabel(cleanName)) return;

      setRecentSearches((prev) => {
        const existing = prev.find((r) => isSameRecentPlace(r, item));
        const entry: RecentLocationItem = {
          id: existing?.id ?? makeLocationId(item.lat, item.lng),
          backendId: existing?.backendId,
          name: cleanName,
          state: item.state || existing?.state || 'India',
          district: item.district ?? existing?.district ?? '',
          lat: item.lat,
          lng: item.lng,
          pinned: existing?.pinned ?? false,
          savedAt: new Date().toISOString(),
        };
        const rest = prev.filter((r) => !isSameRecentPlace(r, item));
        const next = sortRecent([entry, ...rest]);
        persistRecent(next);
        return next;
      });
    },
    []
  );

  const removeRecentSearch = useCallback(
    (id: string) => {
      setRecentSearches((prev) => {
        const target = prev.find((item) => item.id === id);
        if (target?.backendId && isAuthenticated && token) {
          void farmsApi.remove(token, target.backendId).catch(() => undefined);
        }
        const next = prev.filter((item) => item.id !== id);
        persistRecent(next);
        return next;
      });
    },
    [isAuthenticated, token]
  );

  const clearRecentSearches = useCallback(() => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item.pinned);
      persistRecent(next);
      return next;
    });
  }, []);

  const togglePinFarm = useCallback(
    (item: Omit<RecentLocationItem, 'id' | 'savedAt' | 'pinned' | 'backendId'>) => {
      const cleanName = item.name.trim() || 'My Farm';

      setRecentSearches((prev) => {
        const existing = prev.find((r) => sameCoords(r.lat, r.lng, item.lat, item.lng));
        const willPin = !(existing?.pinned ?? false);

        // Sync pin state to SQLite if authenticated
        if (isAuthenticated && token) {
          if (willPin) {
            void farmsApi
              .create(token, {
                name: cleanName,
                state: item.state || 'India',
                district: item.district ?? '',
                lat: item.lat,
                lng: item.lng,
                is_pinned: true,
              })
              .then(({ farm }) => {
                setRecentSearches((curr) => {
                  const updated = sortRecent(
                    curr.map((c) =>
                      sameCoords(c.lat, c.lng, farm.lat, farm.lng)
                        ? { ...c, id: `db-${farm.id}`, backendId: farm.id, pinned: true }
                        : { ...c, pinned: false }
                    )
                  );
                  persistRecent(updated);
                  return updated;
                });
              })
              .catch(() => undefined);
          } else if (existing?.backendId) {
            void farmsApi.remove(token, existing.backendId).catch(() => undefined);
          }
        }

        const updatedBase = prev
          .filter((r) => !sameCoords(r.lat, r.lng, item.lat, item.lng))
          .map((r) => (willPin ? { ...r, pinned: false } : r));

        const target: RecentLocationItem = {
          id: existing?.id ?? makeLocationId(item.lat, item.lng),
          backendId: willPin ? existing?.backendId : undefined,
          name: cleanName,
          state: item.state || 'India',
          district: item.district ?? '',
          lat: item.lat,
          lng: item.lng,
          pinned: willPin,
          savedAt: new Date().toISOString(),
        };

        const next = sortRecent([target, ...updatedBase]);
        persistRecent(next);
        return next;
      });
    },
    [isAuthenticated, token]
  );

  const saveKhasraPlot = useCallback(
    (item: {
      name: string;
      state: string;
      district?: string;
      lat: number;
      lng: number;
      khasra_number: string;
      area_acres: number | null;
      polygon_json: string | null;
    }) => {
      const cleanName = item.name.trim() || 'My Khasra Plot';
      const nowIso = new Date().toISOString();
      const localId = `khasra-${makeLocationId(item.lat, item.lng)}-${item.khasra_number || 'plot'}`;

      if (isAuthenticated && token) {
        void farmsApi
          .create(token, {
            name: cleanName,
            state: item.state || 'India',
            district: item.district ?? '',
            lat: item.lat,
            lng: item.lng,
            is_pinned: true,
            khasra_number: item.khasra_number,
            area_acres: item.area_acres,
            polygon_json: item.polygon_json,
          })
          .then(({ farm }) => {
            setRecentSearches((curr) => {
              const entry: RecentLocationItem = {
                id: `db-${farm.id}`,
                backendId: farm.id,
                name: farm.name,
                state: farm.state,
                district: farm.district,
                lat: farm.lat,
                lng: farm.lng,
                pinned: true,
                khasra_number: farm.khasra_number || '',
                area_acres: farm.area_acres ?? null,
                polygon_json: farm.polygon_json ?? null,
                savedAt: farm.created_at,
              };
              const rest = curr
                .filter((c) => c.id !== localId && c.backendId !== farm.id)
                .map((c) => ({ ...c, pinned: false }));
              const next = sortRecent([entry, ...rest]);
              persistRecent(next);
              return next;
            });
          })
          .catch(() => undefined);
      }

      setRecentSearches((prev) => {
        const entry: RecentLocationItem = {
          id: localId,
          name: cleanName,
          state: item.state || 'India',
          district: item.district ?? '',
          lat: item.lat,
          lng: item.lng,
          pinned: true,
          khasra_number: item.khasra_number,
          area_acres: item.area_acres,
          polygon_json: item.polygon_json,
          savedAt: nowIso,
        };
        const rest = prev
          .filter((r) => r.id !== localId && !sameCoords(r.lat, r.lng, item.lat, item.lng))
          .map((r) => ({ ...r, pinned: false }));
        const next = sortRecent([entry, ...rest]);
        persistRecent(next);
        return next;
      });
    },
    [isAuthenticated, token]
  );

  const isPinnedLocation = useCallback(
    (lat: number, lng: number) =>
      recentSearches.some((item) => item.pinned && sameCoords(item.lat, item.lng, lat, lng)),
    [recentSearches]
  );

  return (
    <LocationContext.Provider
      value={{
        location,
        updateLocation,
        recentSearches,
        addRecentSearch,
        removeRecentSearch,
        clearRecentSearches,
        togglePinFarm,
        saveKhasraPlot,
        isPinnedLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useActiveLocation(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useActiveLocation must be used within a LocationProvider');
  }
  return ctx;
}
