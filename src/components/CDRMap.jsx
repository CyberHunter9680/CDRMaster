import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import {
  Layers,
  Navigation,
  Compass,
  Maximize2,
  Minimize2,
  Route,
  Activity,
  Calendar,
  PhoneCall,
  Radio,
  MapPin,
  Clock,
  PlayCircle,
  AlertCircle
} from 'lucide-react';
import { getColorForIndex } from '../utils/colorPalette';
import { RouteController } from './RouteController';

// Fix Leaflet's default icon path issues in Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export function CDRMap({
  records = [],
  numbers = [],
  selectedNumbers = [],
  focusedNumber = null,
  suspects = [],
  bPartyFilter = null,
  onClearBPartyFilter = null
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const routesLayerRef = useRef(null);
  const activeAnimationMarkerRef = useRef(null);

  // OpenStreetMap is the sole primary map provider
  const [showRoute, setShowRoute] = useState(false);
  const [isPlaybackOpen, setIsPlaybackOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  // 1. Sanitize, validate and filter records
  // Supports valid latitude (-90 to 90) and longitude (-180 to 180)
  const filteredRecords = useMemo(() => {
    if (!records || records.length === 0) return [];

    const validList = [];
    for (const r of records) {
      if (!r || r.lat === null || r.lat === undefined || r.lng === null || r.lng === undefined) continue;
      const lat = typeof r.lat === 'number' ? r.lat : parseFloat(r.lat);
      const lng = typeof r.lng === 'number' ? r.lng : parseFloat(r.lng);
      if (isNaN(lat) || isNaN(lng)) continue;
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
      if (lat === 0 && lng === 0) continue; // skip null island

      validList.push({
        ...r,
        lat,
        lng,
        caller: r.caller !== undefined && r.caller !== null ? String(r.caller).trim() : '',
        called: r.called !== undefined && r.called !== null ? String(r.called).trim() : ''
      });
    }

    let list = validList;

    // Filter by selected target numbers if specified
    if (selectedNumbers && selectedNumbers.length > 0) {
      const set = new Set(selectedNumbers.map(n => String(n).trim()));
      const filteredByNumber = list.filter(r => (r.caller && set.has(r.caller)) || (r.called && set.has(r.called)));
      // Only apply filter if it doesn't eliminate all records
      if (filteredByNumber.length > 0) {
        list = filteredByNumber;
      }
    }

    // Filter by B-Party if active
    if (bPartyFilter) {
      const bFilter = String(bPartyFilter).trim();
      list = list.filter(r => r.called === bFilter || r.caller === bFilter);
    }

    return list;
  }, [records, selectedNumbers, bPartyFilter]);

  // Pre-calculate count of records at each coordinate for multiple records handling
  const locationCounts = useMemo(() => {
    const map = new Map();
    filteredRecords.forEach(r => {
      const key = `${r.lat.toFixed(5)},${r.lng.toFixed(5)}`;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [filteredRecords]);

  // Group trajectories chronologically for route/movement drawing
  const numberTrajectories = useMemo(() => {
    const trajectories = {};
    const numbersToTrack = (selectedNumbers && selectedNumbers.length > 0)
      ? selectedNumbers.map(n => String(n).trim())
      : Array.from(new Set(filteredRecords.map(r => r.caller).filter(Boolean))).slice(0, 5);

    numbersToTrack.forEach((num) => {
      let numRecords = filteredRecords.filter(r => r.caller === num || r.called === num);
      numRecords.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      if (numRecords.length > 0) {
        const numIdx = numbers.findIndex(n => String(typeof n === 'string' ? n : n.phoneNumber).trim() === num);
        trajectories[num] = {
          color: getColorForIndex(numIdx !== -1 ? numIdx : 0),
          records: numRecords
        };
      }
    });
    return trajectories;
  }, [filteredRecords, selectedNumbers, numbers]);

  const playbackSequence = useMemo(() => {
    return [...filteredRecords].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [filteredRecords]);

  // Initialize Leaflet Map with Canvas Renderer for Ultra High Performance
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    // StrictMode / Remount safety: clear any previous leaflet instance id on the DOM node
    if (container._leaflet_id && !mapInstanceRef.current) {
      container._leaflet_id = null;
    }

    if (!mapInstanceRef.current) {
      // Determine initial center from available records or fallback to India central/NCR
      const startCenter = filteredRecords.length > 0 && filteredRecords[0].lat && filteredRecords[0].lng
        ? [filteredRecords[0].lat, filteredRecords[0].lng]
        : [28.6139, 77.2090]; // Delhi / NCR Default

      const map = L.map(container, {
        center: startCenter,
        zoom: 12,
        zoomControl: false,
        attributionControl: false,
        preferCanvas: true,
        fadeAnimation: true
      });

      L.control.zoom({ position: 'topright' }).addTo(map);

      const routesLayer = L.layerGroup().addTo(map);
      const markersLayer = L.layerGroup().addTo(map);

      markersLayerRef.current = markersLayer;
      routesLayerRef.current = routesLayer;
      mapInstanceRef.current = map;

      // Immediate size invalidation
      map.invalidateSize({ pan: false });
    }

    return () => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.off();
          mapInstanceRef.current.remove();
        } catch (e) {
          console.warn('Map cleanup error:', e);
        }
        mapInstanceRef.current = null;
      }
      if (container) {
        container._leaflet_id = null;
      }
    };
  }, []);

  // Multi-Stage Container Resize Handling (Eliminates gray tile delays / blank container lag)
  useEffect(() => {
    if (!mapInstanceRef.current || !mapContainerRef.current) return;
    const map = mapInstanceRef.current;

    const handleResize = () => {
      if (map && mapContainerRef.current && mapContainerRef.current.clientHeight > 0) {
        map.invalidateSize({ pan: false });
      }
    };

    let resizeObserver = null;
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      resizeObserver.observe(mapContainerRef.current);
    }
    window.addEventListener('resize', handleResize);

    // Staggered triggers to guarantee proper size as layout calculates
    const timeouts = [
      setTimeout(handleResize, 10),
      setTimeout(handleResize, 60),
      setTimeout(handleResize, 150),
      setTimeout(handleResize, 300),
      setTimeout(handleResize, 600),
      setTimeout(handleResize, 1200)
    ];

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      timeouts.forEach(clearTimeout);
    };
  }, []);

  // Dedicated OpenStreetMap (Open Map API) Tile Layer
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        map.removeLayer(layer);
      }
    });

    const tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const fallbackUrl = 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png';

    const tileLayer = L.tileLayer(tileUrl, {
      maxZoom: 19,
      subdomains: ['a', 'b', 'c'],
      keepBuffer: 8,
      updateWhenIdle: false,
      updateWhenZooming: true,
      crossOrigin: true
    }).addTo(map);

    // Silent failover to humanitarian mirror if standard OSM encounters transient network drops
    let failedCount = 0;
    let swapped = false;
    tileLayer.on('tileerror', () => {
      failedCount++;
      if (failedCount >= 4 && !swapped && mapInstanceRef.current) {
        swapped = true;
        try {
          map.removeLayer(tileLayer);
          L.tileLayer(fallbackUrl, {
            maxZoom: 19,
            subdomains: ['a', 'b', 'c'],
            keepBuffer: 4,
            updateWhenIdle: false
          }).addTo(map);
        } catch (err) {}
      }
    });

    setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize({ pan: false });
      }
    }, 50);

  }, []);

  // High-Speed Canvas Marker & Route Rendering
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current || !routesLayerRef.current) return;

    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    const routesLayer = routesLayerRef.current;

    markersLayer.clearLayers();
    routesLayer.clearLayers();

    if (activeAnimationMarkerRef.current) {
      map.removeLayer(activeAnimationMarkerRef.current);
      activeAnimationMarkerRef.current = null;
    }

    if (filteredRecords.length === 0) return;

    const bounds = L.latLngBounds([]);

    // 1. Draw Routes
    if (showRoute) {
      Object.entries(numberTrajectories).forEach(([phone, data]) => {
        const { color, records: numRecords } = data;
        if (numRecords.length < 1) return;

        const latLngs = numRecords.map(r => [r.lat, r.lng]);

        // Glowing backdrop polyline
        L.polyline(latLngs, {
          color: color.hex,
          weight: 6,
          opacity: 0.3,
          lineCap: 'round'
        }).addTo(routesLayer);

        // Core line
        L.polyline(latLngs, {
          color: color.hex,
          weight: 3,
          opacity: 0.95,
          dashArray: '6, 6',
          lineCap: 'round'
        }).addTo(routesLayer);

        // Waypoints (Flags for Start/End)
        if (numRecords.length > 0) {
          const startR = numRecords[0];
          const endR = numRecords[numRecords.length - 1];

          const startIcon = L.divIcon({
            html: `<div class="waypoint-badge" style="background: #10B981; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.3); font-size: 11px;">🚩</div>`,
            className: 'custom-waypoint',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });
          L.marker([startR.lat, startR.lng], { icon: startIcon, zIndexOffset: 600 }).addTo(routesLayer);

          if (numRecords.length > 1) {
            const endIcon = L.divIcon({
              html: `<div class="waypoint-badge" style="background: #EF4444; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.3); font-size: 11px;">🏁</div>`,
              className: 'custom-waypoint',
              iconSize: [24, 24],
              iconAnchor: [12, 12]
            });
            L.marker([endR.lat, endR.lng], { icon: endIcon, zIndexOffset: 600 }).addTo(routesLayer);
          }
        }
      });
    }

    // 2. High-Performance Canvas CircleMarkers
    filteredRecords.forEach((record) => {
      const numIdx = numbers.findIndex(n => String(typeof n === 'string' ? n : n.phoneNumber).trim() === record.caller);
      const color = getColorForIndex(numIdx !== -1 ? numIdx : 0);

      const latLng = [record.lat, record.lng];
      bounds.extend(latLng);

      const locKey = `${record.lat.toFixed(5)},${record.lng.toFixed(5)}`;
      const hitsAtTower = locationCounts.get(locKey) || 1;

      const circleMarker = L.circleMarker(latLng, {
        radius: hitsAtTower > 20 ? 9 : 7,
        fillColor: color.hex,
        color: '#ffffff',
        weight: 1.5,
        opacity: 0.9,
        fillOpacity: 0.85
      }).addTo(markersLayer);

      // Bind rich popup on click
      const popupHtml = `
        <div class="p-3 font-sans text-xs min-w-[250px] max-w-[310px]">
          <div class="flex items-center justify-between pb-2 mb-2 border-b border-slate-700">
            <span class="font-semibold text-blue-400">${record.callType || 'Call Record'}</span>
            <span class="text-slate-400 text-[11px]">${record.duration ? `${record.duration}s` : '0s'}</span>
          </div>
          
          <div class="space-y-1.5 text-slate-200">
            <div class="flex justify-between items-center text-[11px]">
              <span class="text-slate-400">Caller (A):</span>
              <span class="font-medium text-white">+91 ${record.caller}</span>
            </div>

            <div class="flex justify-between items-center text-[11px]">
              <span class="text-slate-400">Called (B):</span>
              <span class="font-medium text-amber-300">+91 ${record.called}</span>
            </div>

            ${record.bPartyProvider ? `
              <div class="flex justify-between items-center text-[10px] text-slate-300">
                <span class="text-slate-400">Carrier:</span>
                <span class="font-medium text-slate-200 truncate max-w-[170px]" title="${record.bPartyProvider}">${record.bPartyProvider}</span>
              </div>
            ` : ''}

            <div class="flex justify-between items-center text-[10px] text-slate-400">
              <span>Time:</span>
              <span>${record.timestampFormatted || record.timestamp}</span>
            </div>

            <div class="flex flex-col pt-1.5 border-t border-slate-700/80 space-y-0.5">
              <span class="text-slate-400 text-[10px] font-medium">Tower Location:</span>
              <span class="text-slate-200 text-[11px] leading-tight break-words font-medium" title="${record.towerAddress || record.locationName || record.cellId}">
                ${record.towerAddress || record.locationName || record.cellId}
              </span>
            </div>

            <div class="flex items-center justify-between text-[10px] text-slate-400 pt-1">
              <span>Coordinates:</span>
              <span class="text-slate-300 font-medium">${Number(record.lat).toFixed(6)}, ${Number(record.lng).toFixed(6)} (${record.azimuth || 0}°)</span>
            </div>

            ${hitsAtTower > 1 ? `
              <div class="flex items-center justify-between text-[10px] text-amber-400 pt-0.5">
                <span>Calls at this Site:</span>
                <span class="font-semibold">${hitsAtTower.toLocaleString()}</span>
              </div>
            ` : ''}

            ${record.imei ? `
              <div class="flex items-center justify-between text-[10px] text-slate-400">
                <span>IMEI:</span>
                <span>${record.imei}</span>
              </div>
            ` : ''}

            <div class="mt-2.5 grid grid-cols-2 gap-1.5">
              <a
                href="https://www.openstreetmap.org/?mlat=${Number(record.lat).toFixed(6)}&mlon=${Number(record.lng).toFixed(6)}#map=16/${Number(record.lat).toFixed(6)}/${Number(record.lng).toFixed(6)}"
                target="_blank"
                rel="noopener noreferrer"
                class="flex items-center justify-center space-x-1 py-1.5 px-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-medium text-[10px] transition-colors"
                title="View on OpenStreetMap"
              >
                <span>🗺️ OpenMap</span>
                <span>↗</span>
              </a>
              <a
                href="https://maps.google.com/maps?q=${Number(record.lat).toFixed(6)},${Number(record.lng).toFixed(6)}"
                target="_blank"
                rel="noopener noreferrer"
                class="flex items-center justify-center space-x-1 py-1.5 px-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-[10px] transition-colors shadow-sm"
                title="View on Google Maps"
              >
                <span>📍 Google</span>
                <span>↗</span>
              </a>
            </div>
          </div>
        </div>
      `;

      circleMarker.bindPopup(popupHtml);
    });

    // Safe fitBounds with container dimension check
    const applyBounds = () => {
      if (!mapInstanceRef.current || !bounds.isValid()) return;
      const container = mapContainerRef.current;
      if (!container || container.clientHeight === 0 || container.clientWidth === 0) {
        setTimeout(applyBounds, 100);
        return;
      }
      map.invalidateSize({ pan: false });
      if (filteredRecords.length === 1) {
        map.setView([filteredRecords[0].lat, filteredRecords[0].lng], 15);
      } else {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      }
    };

    applyBounds();

  }, [filteredRecords, showRoute, numberTrajectories, numbers, locationCounts]);

  // Focus on specific number
  useEffect(() => {
    if (!focusedNumber || !mapInstanceRef.current) return;
    const numRecords = filteredRecords.filter(r => r.caller === focusedNumber || r.called === focusedNumber);
    if (numRecords.length === 0) return;

    const bounds = L.latLngBounds(numRecords.map(r => [r.lat, r.lng]));
    if (bounds.isValid()) {
      if (numRecords.length === 1) {
        mapInstanceRef.current.setView([numRecords[0].lat, numRecords[0].lng], 15);
      } else {
        mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
      }
    }
  }, [focusedNumber, filteredRecords]);

  // Playback step update
  useEffect(() => {
    if (!mapInstanceRef.current || !isPlaybackOpen || playbackSequence.length === 0) return;

    const map = mapInstanceRef.current;
    const currentRec = playbackSequence[currentStep];
    if (!currentRec) return;

    if (activeAnimationMarkerRef.current) {
      map.removeLayer(activeAnimationMarkerRef.current);
    }

    const numIdx = numbers.findIndex(n => String(typeof n === 'string' ? n : n.phoneNumber).trim() === currentRec.caller);
    const color = getColorForIndex(numIdx !== -1 ? numIdx : 0);

    const animHtml = `
      <div class="relative w-10 h-10 flex items-center justify-center">
        <div class="absolute inset-0 rounded-full animate-ping opacity-75" style="background: ${color.hex};"></div>
        <div class="w-6 h-6 rounded-full border-2 border-white shadow-2xl flex items-center justify-center font-bold text-[10px] text-white" style="background: ${color.hex};">
          ${currentStep + 1}
        </div>
      </div>
    `;

    const icon = L.divIcon({
      html: animHtml,
      className: 'active-anim-marker',
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    });

    const marker = L.marker([currentRec.lat, currentRec.lng], { icon, zIndexOffset: 1000 }).addTo(map);
    activeAnimationMarkerRef.current = marker;

    map.panTo([currentRec.lat, currentRec.lng], { animate: true, duration: 0.4 });

  }, [currentStep, isPlaybackOpen, playbackSequence, numbers]);

  const activeRec = playbackSequence[currentStep];

  return (
    <div className="relative w-full h-full flex-1 rounded-xl overflow-hidden border border-slate-800 shadow-sm bg-slate-950 flex flex-col isolate z-0 min-h-[450px]">

      {/* Top Map Control Bar */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2">

        {/* OpenStreetMap Active Badge */}
        <div className="flex items-center rounded-lg bg-slate-900/90 px-3 py-1.5 border border-slate-700/80 text-xs shadow-md space-x-2">
          <span>🗺️</span>
          <span className="text-slate-200 font-medium">OpenStreetMap</span>
        </div>

        {/* Live Marker Count Pill */}
        <div className="bg-slate-900/90 px-3 py-1.5 rounded-lg border border-slate-700/80 text-xs flex items-center space-x-2 shadow-md">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span className="text-slate-300">
            {filteredRecords.length.toLocaleString()} Hits Plotted
          </span>
        </div>

        {/* Active B-Party Filter Pill */}
        {bPartyFilter && (
          <div className="bg-slate-900/95 px-3 py-1.5 rounded-lg border border-blue-500/40 text-xs flex items-center space-x-2 shadow-md">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span className="text-blue-400 font-medium">
              B-Party: +91 {bPartyFilter}
            </span>
            {onClearBPartyFilter && (
              <button
                onClick={onClearBPartyFilter}
                className="ml-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-750 text-slate-300 text-[10px] font-medium border border-slate-700 transition-colors"
                title="Clear B-Party Filter"
              >
                Clear
              </button>
            )}
          </div>
        )}

      </div>

      {/* TOP-RIGHT CORNER: USER'S REQUESTED "DRAW ROUTE" CHECKBOX & TIMELINE BUTTON */}
      <div className="absolute top-3 right-12 z-20 flex items-center space-x-2">

        {/* Trajectory Checkbox Toggle */}
        <label className="flex items-center space-x-2.5 px-3.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-slate-600 text-xs font-medium text-slate-200 cursor-pointer shadow-md transition-colors select-none">
          <input
            type="checkbox"
            checked={showRoute}
            onChange={(e) => {
              setShowRoute(e.target.checked);
              if (e.target.checked && playbackSequence.length > 0) {
                setIsPlaybackOpen(true);
              }
            }}
            className="w-4 h-4 rounded border-slate-600 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-900 cursor-pointer accent-blue-600"
          />
          <Route className="w-4 h-4 text-blue-400" />
          <span>Movement Path</span>
        </label>

        {/* Timeline Playback Toggle */}
        {showRoute && (
          <button
            onClick={() => setIsPlaybackOpen(!isPlaybackOpen)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors shadow-md ${isPlaybackOpen
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-slate-900/90 text-slate-300 hover:text-white border-slate-700'
              }`}
          >
            <PlayCircle className="w-4 h-4" />
            <span>Playback</span>
          </button>
        )}

      </div>

      {/* Leaflet Map Canvas Container */}
      <div ref={mapContainerRef} className="flex-1 w-full h-full min-h-[450px] z-0" />

      {/* Empty State Overlay when no coordinates are present */}
      {filteredRecords.length === 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none p-4">
          <div className="bg-slate-900/95 p-5 rounded-xl border border-slate-700 shadow-xl max-w-sm text-center pointer-events-auto">
            <AlertCircle className="w-7 h-7 text-blue-400 mx-auto mb-2 opacity-80" />
            <h4 className="text-white font-semibold text-sm mb-1">No Markers Plotted</h4>
            <p className="text-slate-400 text-xs leading-relaxed">
              Select one or more phone numbers from the left panel, or verify that the uploaded CDR contains valid tower coordinates.
            </p>
          </div>
        </div>
      )}

      {/* Timeline Movement Playback Controller at Bottom */}
      {isPlaybackOpen && showRoute && (
        <RouteController
          totalSteps={playbackSequence.length}
          currentStep={currentStep}
          onStepChange={setCurrentStep}
          currentTimestamp={activeRec?.timestampFormatted || activeRec?.timestamp}
          currentLocationName={activeRec ? `${activeRec.locationName || activeRec.cellId} (+91 ${activeRec.caller})` : ''}
          isPlaying={isPlaying}
          setIsPlaying={setIsPlaying}
          playbackSpeed={playbackSpeed}
          setPlaybackSpeed={setPlaybackSpeed}
        />
      )}

      {/* Map Legend Overlay at Bottom-Left */}
      <div className="absolute bottom-4 left-4 z-20 bg-slate-900/90 rounded-xl p-3 border border-slate-800 text-xs shadow-lg hidden md:block">
        <div className="text-slate-400 text-[10px] uppercase tracking-wider mb-1.5 font-medium">
          Targets ({selectedNumbers.length > 0 ? selectedNumbers.length : 'All'} active)
        </div>
        <div className="max-h-28 overflow-y-auto space-y-1.5 pr-2">
          {(selectedNumbers.length > 0 ? selectedNumbers : Array.from(new Set(filteredRecords.map(r => r.caller).filter(Boolean))).slice(0, 5)).map((phone) => {
            const idx = numbers.findIndex(n => String(typeof n === 'string' ? n : n.phoneNumber).trim() === phone);
            const color = getColorForIndex(idx !== -1 ? idx : 0);
            return (
              <div key={phone} className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color.hex }}></span>
                <span className="text-slate-300 font-medium">+91 {phone}</span>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
