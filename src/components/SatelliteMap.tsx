import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { PILOT_CENTER } from '../data/pilotFields';
import type { PilotField, StressLevel } from '../data/pilotFields';
import { isCoordinateLabel } from '../services/geocodeService';

export type MapLayerMode = 'stress' | 'crop' | 'ndvi' | 'ndmi' | 'sar' | 'irrigation';
export type BasemapMode = 'satellite' | 'hybrid' | 'bhuvan' | 'street';

export interface ActiveMapLocation {
  label: string;
  sublabel: string;
  lat: number;
  lon: number;
  zoom?: number;
  isPilotField: boolean;
  cloudCoverPct: number;
}

export interface PinOverlayMetrics {
  stressLevel: StressLevel;
  ndvi: number;
  ndmi: number;
  sarVhDb: number;
}

interface SatelliteMapProps {
  fields: PilotField[];
  selectedFieldId: string | null;
  activeLocation: ActiveMapLocation;
  pinMetrics: PinOverlayMetrics;
  onSelectField: (field: PilotField) => void;
  onMapClick: (lat: number, lon: number) => void;
  layerMode: MapLayerMode;
  basemap: BasemapMode;
  cloudCoverOn: boolean;
  sarPenetrationOn: boolean;
  showScientificOverlays: boolean;
  heightClass?: string;
  drawMode?: boolean;
  drawPoints?: [number, number][];
  onAddDrawPoint?: (lat: number, lon: number) => void;
  curtainEnabled?: boolean;
  clickPinHint?: string;
  kisanMapLabel?: string;
}

const LAYER_LEGENDS: Record<
  MapLayerMode,
  { title: string; items: { color: string; label: string }[] }
> = {
  stress: {
    title: 'Moisture Stress',
    items: [
      { color: '#15803d', label: 'Optimal' },
      { color: '#d97706', label: 'Moderate' },
      { color: '#dc2626', label: 'Critical' },
    ],
  },
  crop: {
    title: 'Crop Type',
    items: [
      { color: '#d97706', label: 'Wheat' },
      { color: '#15803d', label: 'Soybean' },
      { color: '#0284c7', label: 'Paddy' },
      { color: '#7c3aed', label: 'Gram' },
    ],
  },
  ndvi: {
    title: 'NDVI Vigour',
    items: [
      { color: '#15803d', label: '≥ 0.72 High' },
      { color: '#65a30d', label: '0.60–0.71 Med' },
      { color: '#d97706', label: '< 0.60 Low' },
    ],
  },
  ndmi: {
    title: 'NDMI Moisture',
    items: [
      { color: '#0369a1', label: '≥ 0.32 Moist' },
      { color: '#0ea5e9', label: '0.20–0.31 Fair' },
      { color: '#d97706', label: '< 0.20 Dry' },
    ],
  },
  sar: {
    title: 'SAR VH (dB)',
    items: [
      { color: '#0f2a4a', label: '≥ -16.0 dB' },
      { color: '#334155', label: '-17.5 to -16' },
      { color: '#b45309', label: '< -17.5 dB' },
    ],
  },
  irrigation: {
    title: '8-Day Irrigation',
    items: [
      { color: '#15803d', label: 'Hold Water' },
      { color: '#d97706', label: 'Light Soon' },
      { color: '#dc2626', label: 'Irrigate Now' },
    ],
  },
};

function getMetricColor(
  metrics: PinOverlayMetrics,
  mode: MapLayerMode,
  crop?: PilotField['crop']
): string {
  switch (mode) {
    case 'crop': {
      if (!crop) return '#0f2a4a';
      const map: Record<PilotField['crop'], string> = {
        Wheat: '#d97706',
        Soybean: '#15803d',
        Paddy: '#0284c7',
        Gram: '#7c3aed',
      };
      return map[crop];
    }
    case 'ndvi':
      if (metrics.ndvi >= 0.72) return '#15803d';
      if (metrics.ndvi >= 0.6) return '#65a30d';
      return '#d97706';
    case 'ndmi':
      if (metrics.ndmi >= 0.32) return '#0369a1';
      if (metrics.ndmi >= 0.2) return '#0ea5e9';
      return '#d97706';
    case 'sar':
      if (metrics.sarVhDb >= -16.0) return '#0f2a4a';
      if (metrics.sarVhDb >= -17.5) return '#334155';
      return '#b45309';
    case 'irrigation':
      if (metrics.stressLevel === 'Critical') return '#dc2626';
      if (metrics.stressLevel === 'Moderate') return '#d97706';
      return '#15803d';
    case 'stress':
    default:
      if (metrics.stressLevel === 'Critical') return '#dc2626';
      if (metrics.stressLevel === 'Moderate') return '#d97706';
      return '#15803d';
  }
}

function escapeTooltipHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createPinIcon(isPilot: boolean): L.DivIcon {
  const color = isPilot ? '#0F2A4A' : '#15803D';
  return L.divIcon({
    className: 'astrakrish-custom-pin',
    html: `<div style="position:relative;width:28px;height:36px;display:flex;align-items:flex-start;justify-content:center;">
      <div style="width:22px;height:22px;border-radius:9999px;background:${color};border:3px solid #FFFFFF;box-shadow:0 4px 12px rgba(15,23,42,0.35);"></div>
      <div style="position:absolute;bottom:2px;width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:10px solid ${color};"></div>
    </div>`,
    iconSize: [28, 36],
    iconAnchor: [14, 34],
    tooltipAnchor: [0, -32],
  });
}

export default function SatelliteMap({
  fields,
  selectedFieldId,
  activeLocation,
  pinMetrics,
  onSelectField,
  onMapClick,
  layerMode,
  basemap,
  cloudCoverOn,
  sarPenetrationOn,
  showScientificOverlays,
  heightClass = 'h-[460px]',
  drawMode = false,
  drawPoints = [],
  onAddDrawPoint,
  curtainEnabled = false,
  clickPinHint = 'Click anywhere in India to drop a pin',
  kisanMapLabel = 'Kisan Map:',
}: SatelliteMapProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.Layer | null>(null);
  const polygonGroupRef = useRef<L.LayerGroup | null>(null);
  const drawGroupRef = useRef<L.LayerGroup | null>(null);
  const pinRef = useRef<L.Marker | null>(null);
  const aoiCircleRef = useRef<L.Circle | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const onSelectFieldRef = useRef(onSelectField);
  const drawModeRef = useRef(drawMode);
  const onAddDrawPointRef = useRef(onAddDrawPoint);
  const cursorHudRef = useRef<HTMLSpanElement | null>(null);
  const [bhuvanFallbackActive, setBhuvanFallbackActive] = useState(false);
  const [bhuvanLoaded, setBhuvanLoaded] = useState(false);
  const [curtainPct, setCurtainPct] = useState(50);
  const draggingCurtainRef = useRef(false);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
    onSelectFieldRef.current = onSelectField;
    drawModeRef.current = drawMode;
    onAddDrawPointRef.current = onAddDrawPoint;
  }, [onMapClick, onSelectField, drawMode, onAddDrawPoint]);

  // Initialize Leaflet map once + ResizeObserver for smooth mode/frame switches
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: PILOT_CENTER,
      zoom: 12,
      maxZoom: 20,
      zoomControl: true,
    });

    polygonGroupRef.current = L.layerGroup().addTo(map);
    drawGroupRef.current = L.layerGroup().addTo(map);

    map.on('mousemove', (event: L.LeafletMouseEvent) => {
      if (cursorHudRef.current) {
        cursorHudRef.current.textContent = `${event.latlng.lat.toFixed(4)}°N, ${event.latlng.lng.toFixed(4)}°E`;
      }
    });

    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    if (wrapperRef.current) ro.observe(wrapperRef.current);

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      polygonGroupRef.current = null;
      drawGroupRef.current = null;
      pinRef.current = null;
      aoiCircleRef.current = null;
    };
  }, []);

  // Dedicated click handler synced directly with drawMode (never stale, never blocked by zoom/dblclick)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    drawModeRef.current = drawMode;
    if (drawMode) {
      map.doubleClickZoom.disable();
    } else {
      map.doubleClickZoom.enable();
    }

    const handleMapClickEvent = (event: L.LeafletMouseEvent) => {
      if (drawMode && onAddDrawPointRef.current) {
        L.DomEvent.stopPropagation(event);
        onAddDrawPointRef.current(event.latlng.lat, event.latlng.lng);
      } else if (!drawMode) {
        onMapClickRef.current(event.latlng.lat, event.latlng.lng);
      }
    };

    map.off('click');
    map.on('click', handleMapClickEvent);
    return () => {
      map.off('click', handleMapClickEvent);
    };
  }, [drawMode]);

  // Switch cursor & Leaflet drawing class when drawMode toggles
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.cursor = drawMode ? 'crosshair' : '';
    if (drawMode) {
      el.classList.add('astrakrish-drawing');
    } else {
      el.classList.remove('astrakrish-drawing');
    }
  }, [drawMode]);

  // Switch Basemap (Satellite / Hybrid / ISRO Bhuvan with Esri fallback / Street)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    setBhuvanFallbackActive(false);
    setBhuvanLoaded(false);

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
    }

    let bhuvanTimeoutId: number | null = null;
    let nextLayer: L.Layer;
    if (basemap === 'hybrid') {
      // True Satellite Hybrid: Esri World Imagery + Place/Village Labels + Roads/Transportation
      const group = L.layerGroup();
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Esri Imagery + Places + Roads',
          maxNativeZoom: 18,
          maxZoom: 20,
        }
      ).addTo(group);
      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Esri Place & Village Labels',
          maxNativeZoom: 18,
          maxZoom: 20,
          opacity: 0.95,
        }
      ).addTo(group);
      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Esri Roads',
          maxNativeZoom: 18,
          maxZoom: 20,
          opacity: 0.85,
        }
      ).addTo(group);
      nextLayer = group;
    } else if (basemap === 'bhuvan') {
      // Try ISRO Bhuvan NRSC WMS first; on error or 6s timeout, fall back cleanly to Esri Imagery + Reference Labels
      const group = L.layerGroup();
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Esri World Imagery',
          maxNativeZoom: 18,
          maxZoom: 20,
        }
      ).addTo(group);

      let fallbackAdded = false;
      let loadedAnyBhuvanTile = false;
      const activateHonestFallback = () => {
        if (fallbackAdded) return;
        fallbackAdded = true;
        setBhuvanFallbackActive(true);
        setBhuvanLoaded(false);
        L.tileLayer(
          'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
          {
            attribution: 'Esri Reference Labels',
            maxNativeZoom: 18,
            maxZoom: 20,
            opacity: 0.95,
          }
        ).addTo(group);
        L.tileLayer(
          'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
          {
            attribution: 'Esri Roads',
            maxNativeZoom: 18,
            maxZoom: 20,
            opacity: 0.8,
          }
        ).addTo(group);
      };

      const bhuvanWms = L.tileLayer.wms('https://bhuvan-vec1.nrsc.gov.in/bhuvan/gwc/service/wms', {
        layers: 'india3',
        format: 'image/png',
        transparent: true,
        opacity: 0.7,
        maxZoom: 20,
        attribution: 'ISRO Bhuvan NRSC WMS',
      });

      let errorCount = 0;
      bhuvanWms.on('tileerror', () => {
        errorCount += 1;
        if (errorCount >= 2 && !loadedAnyBhuvanTile) {
          if (bhuvanTimeoutId !== null) window.clearTimeout(bhuvanTimeoutId);
          activateHonestFallback();
        }
      });
      bhuvanWms.on('tileload', () => {
        loadedAnyBhuvanTile = true;
        if (bhuvanTimeoutId !== null) window.clearTimeout(bhuvanTimeoutId);
        setBhuvanFallbackActive(false);
        setBhuvanLoaded(true);
      });

      bhuvanTimeoutId = window.setTimeout(() => {
        if (!loadedAnyBhuvanTile) {
          activateHonestFallback();
        }
      }, 6000);

      bhuvanWms.addTo(group);
      nextLayer = group;
    } else if (basemap === 'street') {
      nextLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxNativeZoom: 19,
        maxZoom: 20,
      });
    } else {
      nextLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Esri World Imagery',
          maxNativeZoom: 18,
          maxZoom: 20,
        }
      );
    }

    nextLayer.addTo(map);
    baseLayerRef.current = nextLayer;

    return () => {
      if (bhuvanTimeoutId !== null) window.clearTimeout(bhuvanTimeoutId);
    };
  }, [basemap]);

  // Render Madhya Pradesh Pilot Polygons
  useEffect(() => {
    const group = polygonGroupRef.current;
    if (!group) return;

    group.clearLayers();
    const isOpticalBlocked = showScientificOverlays && cloudCoverOn && !sarPenetrationOn;

    fields.forEach((field) => {
      const isSelected = field.id === selectedFieldId;
      const color = isOpticalBlocked
        ? '#64748b'
        : getMetricColor(
            {
              stressLevel: field.stressLevel,
              ndvi: field.ndvi,
              ndmi: field.ndmi,
              sarVhDb: field.sarVhDb,
            },
            layerMode,
            field.crop
          );

      const poly = L.polygon(field.polygon, {
        color: isSelected ? '#0F2A4A' : color,
        weight: isSelected ? 3.5 : 2,
        fillColor: color,
        fillOpacity: isOpticalBlocked ? 0.2 : isSelected ? 0.5 : 0.34,
        dashArray: isOpticalBlocked ? '6 6' : undefined,
        interactive: !drawMode,
      });

      if (!drawMode) {
        poly.on('click', (e: L.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(e);
          onSelectFieldRef.current(field);
        });

        poly.bindTooltip(
          `<div style="font-size:12px;line-height:1.4">
            <div style="font-weight:700">${escapeTooltipHtml(field.name)}</div>
            <div>Crop: <b>${escapeTooltipHtml(field.crop)}</b> • ${escapeTooltipHtml(field.growthStage)}</div>
            <div>NDVI: <b>${field.ndvi}</b> • NDMI: <b>${field.ndmi}</b></div>
          </div>`,
          { sticky: true }
        );
      }

      poly.addTo(group);
    });
  }, [
    fields,
    selectedFieldId,
    layerMode,
    cloudCoverOn,
    sarPenetrationOn,
    showScientificOverlays,
    drawMode,
  ]);

  // Render custom drawn polygon & vertices (Measure Field Area tool)
  useEffect(() => {
    const group = drawGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (drawPoints.length === 0) return;

    drawPoints.forEach((pt, idx) => {
      // Non-interactive numbered circle marker so rapid vertex placement is never blocked
      L.marker(pt, {
        interactive: false,
        icon: L.divIcon({
          className: 'astrakrish-draw-vertex',
          html: `<div style="width:22px;height:22px;border-radius:9999px;background:#0F2A4A;border:2px solid #FFFFFF;color:#FFFFFF;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(15,23,42,0.45);">${idx + 1}</div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
      }).addTo(group);
    });

    if (drawPoints.length === 2) {
      L.polyline(drawPoints, {
        color: '#38BDF8',
        weight: 3,
        dashArray: '6 5',
        interactive: false,
      }).addTo(group);
    } else if (drawPoints.length >= 3) {
      L.polygon(drawPoints, {
        color: '#38BDF8',
        weight: 2.5,
        fillColor: '#38BDF8',
        fillOpacity: 0.28,
        interactive: false,
      }).addTo(group);
    }
  }, [drawPoints]);

  // Render dynamic 1.5 km spectral AOI circle around non-pilot All-India pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (aoiCircleRef.current) {
      map.removeLayer(aoiCircleRef.current);
      aoiCircleRef.current = null;
    }

    const isOpticalBlocked = showScientificOverlays && cloudCoverOn && !sarPenetrationOn;
    if (!activeLocation.isPilotField) {
      const aoiColor = isOpticalBlocked ? '#64748b' : getMetricColor(pinMetrics, layerMode);
      aoiCircleRef.current = L.circle([activeLocation.lat, activeLocation.lon], {
        radius: 1500,
        color: aoiColor,
        weight: 2.5,
        fillColor: aoiColor,
        fillOpacity: isOpticalBlocked ? 0.16 : 0.32,
        dashArray: isOpticalBlocked ? '6 6' : undefined,
        interactive: !drawMode,
      }).addTo(map);
    }
  }, [
    activeLocation.lat,
    activeLocation.lon,
    activeLocation.isPilotField,
    pinMetrics,
    layerMode,
    cloudCoverOn,
    sarPenetrationOn,
    showScientificOverlays,
    drawMode,
  ]);

  // Update pin marker & fly smoothly when active location changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pinRef.current) {
      map.removeLayer(pinRef.current);
      pinRef.current = null;
    }

    const coordText = `${activeLocation.lat.toFixed(4)}°N, ${activeLocation.lon.toFixed(4)}°E`;
    const labelIsCoords = isCoordinateLabel(activeLocation.label);

    const marker = L.marker([activeLocation.lat, activeLocation.lon], {
      icon: createPinIcon(activeLocation.isPilotField),
      interactive: !drawMode,
    }).addTo(map);

    if (!drawMode) {
      marker.bindTooltip(
        `<div style="font-size:12px;line-height:1.35">
          <div style="font-weight:700">${escapeTooltipHtml(labelIsCoords ? coordText : activeLocation.label)}</div>
          <div>${escapeTooltipHtml(!labelIsCoords ? coordText : 'India AOI (1.5 km buffer)')}</div>
        </div>`,
        { direction: 'top' }
      );
    }
    pinRef.current = marker;

    if (!drawMode) {
      const targetZoom =
        activeLocation.zoom ?? Math.max(map.getZoom(), activeLocation.isPilotField ? 13 : 11);
      map.flyTo([activeLocation.lat, activeLocation.lon], targetZoom, {
        duration: 0.85,
      });
    }
  }, [activeLocation, drawMode]);

  const isOpticalBlocked = showScientificOverlays && cloudCoverOn && !sarPenetrationOn;
  const legend = LAYER_LEGENDS[layerMode];
  const coordShort = `${activeLocation.lat.toFixed(3)}°N, ${activeLocation.lon.toFixed(3)}°E`;
  const hideDuplicateCoord = isCoordinateLabel(activeLocation.label);

  return (
    <div
      ref={wrapperRef}
      className={`relative isolate ${heightClass} w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-sm dark:border-[#1E293B] dark:bg-[#111827]`}
    >
      <div ref={containerRef} className="relative z-0 h-full w-full" />

      {/* Interactive SAR vs Optical Split-Screen Curtain Slider (Scientist Mode) */}
      {showScientificOverlays && curtainEnabled && (
        <div
          className="pointer-events-none absolute inset-0 z-[450] select-none overflow-hidden"
          onPointerMove={(e) => {
            if (!draggingCurtainRef.current || !wrapperRef.current) return;
            const rect = wrapperRef.current.getBoundingClientRect();
            const pct = Math.min(96, Math.max(4, ((e.clientX - rect.left) / rect.width) * 100));
            setCurtainPct(Math.round(pct));
          }}
          onPointerUp={() => {
            draggingCurtainRef.current = false;
          }}
        >
          {/* Left Clipped Layer: Optical Sentinel-2 — Cloud Obscured */}
          <div
            className="absolute inset-0"
            style={{
              clipPath: `inset(0 ${100 - curtainPct}% 0 0)`,
              background:
                'repeating-radial-gradient(circle at 22% 30%, rgba(241,245,249,0.92) 0, rgba(226,232,240,0.88) 70px, rgba(203,213,225,0.84) 150px)',
              backdropFilter: 'blur(5px) grayscale(0.55)',
            }}
          >
            <div className="absolute left-3 top-14 rounded-lg border border-[#475569]/40 bg-[#0F172A]/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-md">
              Optical Sentinel-2 — Cloud Obscured
            </div>
          </div>

          {/* Right Clipped Tint + Label: All-Weather C-Band SAR / NDVI Stress Layer */}
          <div
            className="absolute inset-0"
            style={{
              clipPath: `inset(0 0 0 ${curtainPct}%)`,
              background: 'rgba(15, 42, 74, 0.14)',
            }}
          >
            <div className="absolute right-3 top-14 rounded-lg border border-[#15803D]/50 bg-[#052E16]/90 px-2.5 py-1 text-[10px] font-bold text-[#86EFAC] shadow-md">
              All-Weather C-Band SAR / NDVI Stress Layer
            </div>
          </div>

          {/* Draggable Vertical Curtain Divider */}
          <div
            className="pointer-events-auto absolute inset-y-0 w-1 -translate-x-1/2 cursor-ew-resize bg-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.85)]"
            style={{ left: `${curtainPct}%` }}
            onPointerDown={(e) => {
              draggingCurtainRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!draggingCurtainRef.current || !wrapperRef.current) return;
              const rect = wrapperRef.current.getBoundingClientRect();
              const pct = Math.min(96, Math.max(4, ((e.clientX - rect.left) / rect.width) * 100));
              setCurtainPct(Math.round(pct));
            }}
            onPointerUp={() => {
              draggingCurtainRef.current = false;
            }}
          >
            <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#0F2A4A] text-xs font-black text-white shadow-xl">
              ↔
            </div>
          </div>

          {/* Accessible Bottom Scrubber */}
          <div className="pointer-events-auto absolute bottom-12 left-1/2 flex w-60 -translate-x-1/2 items-center gap-2 rounded-full border border-[#38BDF8]/40 bg-[#0F2A4A]/90 px-3 py-1 text-[10px] font-bold text-white shadow-lg">
            <span>OPT</span>
            <input
              type="range"
              min="4"
              max="96"
              value={curtainPct}
              aria-label="SAR versus Optical curtain slider"
              onChange={(e) => setCurtainPct(Number(e.target.value))}
              className="w-full accent-[#38BDF8]"
            />
            <span>SAR</span>
          </div>
        </div>
      )}

      {/* Monsoon Cloud Obstruction Veil (Scientist Mode + Optical-only + Clouds ON) */}
      {isOpticalBlocked && (
        <div
          className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center p-4"
          style={{
            background:
              'radial-gradient(circle at 30% 35%, rgba(248,250,252,0.88), rgba(203,213,225,0.78) 50%, rgba(148,163,184,0.72) 100%)',
            backdropFilter: 'blur(3px)',
          }}
        >
          <div className="max-w-md rounded-2xl border border-[#D97706]/50 bg-[#FFFFFF] p-5 text-center shadow-xl dark:bg-[#111827]">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#D97706]">
              Optical Obscured ({activeLocation.cloudCoverPct}% Monsoon Cloud Cover)
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              Optical obscured by monsoon cloud cover — enable{' '}
              <span className="font-bold text-[#0F2A4A] dark:text-[#38BDF8]">Sentinel-1 SAR</span>{' '}
              to penetrate clouds and resume uninterrupted C-band radar monitoring.
            </p>
          </div>
        </div>
      )}

      {/* SAR Active Radar Badge */}
      {showScientificOverlays && cloudCoverOn && sarPenetrationOn && (
        <div className="pointer-events-none absolute left-3 top-3 z-[400] rounded-lg border border-[#0F2A4A]/20 bg-[#FFFFFF]/95 px-3 py-1.5 text-xs font-semibold text-[#0F2A4A] shadow-md dark:border-[#38BDF8]/30 dark:bg-[#111827]/95 dark:text-[#38BDF8]">
          <span className="font-extrabold text-[#15803D] dark:text-[#22C55E]">
            SAR C-BAND ACTIVE:
          </span>{' '}
          Penetrating {activeLocation.cloudCoverPct}% cloud cover
        </div>
      )}

      {/* Draw Mode Banner */}
      {drawMode && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-[420] -translate-x-1/2 rounded-full border border-[#38BDF8]/50 bg-[#0F2A4A]/95 px-4 py-1.5 text-center text-xs font-bold text-white shadow-lg">
          {drawPoints.length < 3
            ? `Click 3+ points on the map to draw your field boundary (${drawPoints.length} placed)`
            : `Field boundary active: ${drawPoints.length} vertices — click to add more`}
        </div>
      )}

      {/* Honest Active Basemap Attribution Badge for ISRO Bhuvan */}
      {basemap === 'bhuvan' && (
        <div
          className={`pointer-events-none absolute left-3 top-12 z-[400] max-w-[80%] rounded-lg border px-2.5 py-1 text-[10px] font-bold shadow-sm ${
            bhuvanFallbackActive
              ? 'border-[#D97706]/40 bg-[#FFFBEB]/95 text-[#92400E] dark:bg-[#451A03]/90 dark:text-[#FCD34D]'
              : bhuvanLoaded
                ? 'border-[#15803D]/40 bg-[#F0FDF4]/95 text-[#15803D] dark:bg-[#052E16]/90 dark:text-[#86EFAC]'
                : 'border-[#0F2A4A]/25 bg-[#FFFFFF]/95 text-[#0F2A4A] dark:bg-[#111827]/95 dark:text-[#38BDF8]'
          }`}
        >
          {bhuvanFallbackActive
            ? 'ISRO Bhuvan WMS timed out — Active: Esri World Imagery + Reference Labels'
            : bhuvanLoaded
              ? 'Active Layer: ISRO Bhuvan NRSC WMS + Esri World Imagery'
              : 'Connecting to ISRO Bhuvan NRSC WMS (auto-fallback to Esri Imagery + Labels in 6s)…'}
        </div>
      )}

      {/* Live Cursor Coordinate HUD (Scientist Mode) */}
      {showScientificOverlays ? (
        <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]/95 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0F2A4A] shadow-sm dark:border-[#1E293B] dark:bg-[#111827]/95 dark:text-[#38BDF8]">
          <span ref={cursorHudRef}>{coordShort}</span>
        </div>
      ) : (
        <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]/95 px-2.5 py-1 text-[11px] font-medium text-[#475569] shadow-sm dark:border-[#1E293B] dark:bg-[#111827]/95 dark:text-[#CBD5E1]">
          {clickPinHint}
        </div>
      )}

      {/* Bottom-Left Active Status Pill (deduplicated coordinates) */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] max-w-[60%] truncate rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]/95 px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] shadow-sm dark:border-[#1E293B] dark:bg-[#111827]/95 dark:text-[#F1F5F9]">
        <span
          className={
            activeLocation.isPilotField
              ? 'text-[#0F2A4A] dark:text-[#38BDF8]'
              : 'text-[#15803D] dark:text-[#22C55E]'
          }
        >
          {showScientificOverlays
            ? activeLocation.isPilotField
              ? 'MP Pilot:'
              : 'All-India Pin:'
            : kisanMapLabel}
        </span>{' '}
        {hideDuplicateCoord ? coordShort : `${activeLocation.label} • ${coordShort}`}
      </div>

      {/* Compact Bottom-Right Spectral Layer Color Legend */}
      {showScientificOverlays && (
        <div className="pointer-events-none absolute bottom-8 right-3 z-[400] rounded-xl border border-[#E2E8F0] bg-[#FFFFFF]/95 px-3 py-2 shadow-md dark:border-[#1E293B] dark:bg-[#111827]/95">
          <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
            {legend.title}
          </p>
          <div className="space-y-1">
            {legend.items.map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-1.5 text-[10px] font-semibold text-[#334155] dark:text-[#CBD5E1]"
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm border border-black/10"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
