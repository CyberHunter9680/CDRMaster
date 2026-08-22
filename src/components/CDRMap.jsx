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
  PlayCircle
} from 'lucide-react';
import { getColorForIndex } from '../utils/colorPalette';
import { RouteController } from './RouteController';

export function CDRMap({
  records = [],
  numbers = [],
  selectedNumbers = [],
  focusedNumber = null,
  suspects = []
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const routesLayerRef = useRef(null);
  const activeAnimationMarkerRef = useRef(null);

  // Map state controls
  const [tileLayerType, setTileLayerType] = useState('dark');
  const [showRoute, setShowRoute] = useState(false);
  const [isPlaybackOpen, setIsPlaybackOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  // Filter records belonging to selected numbers
  const filteredRecords = useMemo(() => {
    if (!selectedNumbers || selectedNumbers.length === 0) return [];
    const set = new Set(selectedNumbers);
    return records.filter(r => (r.caller && set.has(r.caller)) || (r.called && set.has(r.called)));
  }, [records, selectedNumbers]);

  // Group trajectories chronologically
  const numberTrajectories = useMemo(() => {
    const trajectories = {};
    selectedNumbers.forEach((num) => {
      const numRecords = records
        .filter(r => r.caller === num || r.called === num)
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      if (numRecords.length > 0) {
        const numIdx = numbers.findIndex(n => (typeof n === 'string' ? n : n.phoneNumber) === num);
        trajectories[num] = {
          color: getColorForIndex(numIdx !== -1 ? numIdx : 0),
          records: numRecords
        };
      }
    });
    return trajectories;
  }, [records, selectedNumbers, numbers]);

  const playbackSequence = useMemo(() => {
    return [...filteredRecords].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [filteredRecords]);

  // Initialize Leaflet Map with Canvas Renderer for Ultra High Performance
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const canvasRenderer = L.canvas({ tolerance: 5 });

      const map = L.map(mapContainerRef.current, {
        center: [28.6139, 77.2090],
        zoom: 12,
        zoomControl: false,
        attributionControl: false,
        preferCanvas: true,
        renderer: canvasRenderer
      });

      L.control.zoom({ position: 'topright' }).addTo(map);

      const markersLayer = L.layerGroup().addTo(map);
      const routesLayer = L.layerGroup().addTo(map);

      markersLayerRef.current = markersLayer;
      routesLayerRef.current = routesLayer;
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Base Tile Layer
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        map.removeLayer(layer);
      }
    });

    let tileUrl = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
    let maxZoom = 19;

    if (tileLayerType === 'streets') {
      tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    } else if (tileLayerType === 'satellite') {
      tileUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    }

    L.tileLayer(tileUrl, {
      maxZoom,
      subdomains: 'abcd'
    }).addTo(map);

  }, [tileLayerType]);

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
            html: `<div class="waypoint-badge" style="background: #10B981; width: 24px; height: 24px;">🚩</div>`,
            className: 'custom-waypoint',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });
          L.marker([startR.lat, startR.lng], { icon: startIcon, zIndexOffset: 600 }).addTo(routesLayer);

          if (numRecords.length > 1) {
            const endIcon = L.divIcon({
              html: `<div class="waypoint-badge" style="background: #EF4444; width: 24px; height: 24px;">🏁</div>`,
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
      const numIdx = numbers.findIndex(n => (typeof n === 'string' ? n : n.phoneNumber) === record.caller);
      const color = getColorForIndex(numIdx !== -1 ? numIdx : 0);

      const latLng = [record.lat, record.lng];
      bounds.extend(latLng);

      const circleMarker = L.circleMarker(latLng, {
        radius: 7,
        fillColor: color.hex,
        color: '#ffffff',
        weight: 1.5,
        opacity: 0.95,
        fillOpacity: 0.85
      }).addTo(markersLayer);

      const popupHtml = `
        <div class="p-3 font-sans text-xs min-w-[240px]">
          <div class="flex items-center justify-between pb-2 mb-2 border-b border-police-700">
            <div class="flex items-center space-x-1.5">
              <div class="w-2.5 h-2.5 rounded-full" style="background: ${color.hex};"></div>
              <span class="font-mono font-bold text-white text-xs">+91 ${record.caller}</span>
            </div>
            <span class="text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
              record.callType.includes('Incoming')
                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                : record.callType.includes('SMS')
                ? 'bg-purple-950 text-purple-300 border border-purple-500/40'
                : 'bg-blue-950 text-blue-300 border border-blue-500/40'
            }">
              ${record.callType}
            </span>
          </div>

          <div class="space-y-1.5 text-slate-300">
            <div class="flex items-center justify-between">
              <span class="text-slate-400">Other Party:</span>
              <span class="font-mono font-semibold text-slate-100">+91 ${record.called || 'N/A'}</span>
            </div>

            <div class="flex items-center justify-between">
              <span class="text-slate-400">Timestamp:</span>
              <span class="font-mono text-police-cyan">${record.timestampFormatted || record.timestamp}</span>
            </div>

            <div class="flex items-center justify-between">
              <span class="text-slate-400">Call Duration:</span>
              <span class="font-mono text-slate-100 font-semibold">${record.duration} seconds</span>
            </div>

            <div class="flex items-start justify-between pt-1 border-t border-police-800">
              <span class="text-slate-400">Tower Site:</span>
              <span class="font-mono text-right text-slate-200 text-[11px] font-bold max-w-[140px] truncate" title="${record.locationName || record.cellId}">
                ${record.locationName || record.cellId}
              </span>
            </div>

            <div class="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>Coordinates:</span>
              <span class="text-police-cyan font-bold">${record.lat.toFixed(6)}, ${record.lng.toFixed(6)}</span>
            </div>

            ${record.imei ? `
              <div class="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                <span>IMEI:</span>
                <span>${record.imei}</span>
              </div>
            ` : ''}
          </div>
        </div>
      `;

      circleMarker.bindPopup(popupHtml);
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }

  }, [filteredRecords, showRoute, numberTrajectories, tileLayerType, numbers]);

  // Focus on specific number
  useEffect(() => {
    if (!focusedNumber || !mapInstanceRef.current) return;
    const numRecords = records.filter(r => r.caller === focusedNumber || r.called === focusedNumber);
    if (numRecords.length === 0) return;

    const bounds = L.latLngBounds(numRecords.map(r => [r.lat, r.lng]));
    if (bounds.isValid()) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
    }
  }, [focusedNumber, records]);

  // Playback step update
  useEffect(() => {
    if (!mapInstanceRef.current || !isPlaybackOpen || playbackSequence.length === 0) return;

    const map = mapInstanceRef.current;
    const currentRec = playbackSequence[currentStep];
    if (!currentRec) return;

    if (activeAnimationMarkerRef.current) {
      map.removeLayer(activeAnimationMarkerRef.current);
    }

    const numIdx = numbers.findIndex(n => (typeof n === 'string' ? n : n.phoneNumber) === currentRec.caller);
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
    <div className="relative w-full h-full rounded-xl overflow-hidden border border-police-700/80 shadow-2xl bg-police-950 flex flex-col isolate z-0">
      
      {/* Top Map Control Bar */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2">
        
        {/* Layer Switcher */}
        <div className="flex items-center rounded-xl cyber-card p-1 border border-police-700 text-xs shadow-xl">
          <button
            onClick={() => setTileLayerType('dark')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
              tileLayerType === 'dark'
                ? 'bg-police-cyan text-police-950 font-bold shadow-glow-cyan'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Dark Tactical
          </button>
          <button
            onClick={() => setTileLayerType('satellite')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
              tileLayerType === 'satellite'
                ? 'bg-police-cyan text-police-950 font-bold shadow-glow-cyan'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Satellite
          </button>
          <button
            onClick={() => setTileLayerType('streets')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
              tileLayerType === 'streets'
                ? 'bg-police-cyan text-police-950 font-bold shadow-glow-cyan'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Street Map
          </button>
        </div>

        {/* Live Marker Count Pill */}
        <div className="cyber-card px-3 py-1.5 rounded-xl border border-police-700 text-xs font-mono flex items-center space-x-2 shadow-xl">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-slate-200">
            {filteredRecords.length} Hits Rendered (Canvas 60 FPS)
          </span>
        </div>

      </div>

      {/* TOP-RIGHT CORNER: USER'S REQUESTED "DRAW ROUTE" CHECKBOX & TIMELINE BUTTON */}
      <div className="absolute top-3 right-12 z-20 flex items-center space-x-2">
        
        {/* Trajectory Checkbox Toggle */}
        <label className="flex items-center space-x-2.5 px-3.5 py-1.5 rounded-xl cyber-card-glow border border-police-cyan/60 text-xs font-bold text-police-cyan cursor-pointer shadow-glow-cyan transition-all hover:bg-police-900/90 select-none">
          <input
            type="checkbox"
            checked={showRoute}
            onChange={(e) => {
              setShowRoute(e.target.checked);
              if (e.target.checked && playbackSequence.length > 0) {
                setIsPlaybackOpen(true);
              }
            }}
            className="w-4 h-4 rounded border-police-cyan text-police-cyan focus:ring-police-cyan focus:ring-offset-police-950 cursor-pointer accent-police-cyan"
          />
          <Route className="w-4 h-4 text-police-cyan" />
          <span className="tracking-wide">Draw Movement Route</span>
        </label>

        {/* Timeline Playback Toggle */}
        {showRoute && (
          <button
            onClick={() => setIsPlaybackOpen(!isPlaybackOpen)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              isPlaybackOpen
                ? 'bg-police-cyan text-police-950 border-police-cyan shadow-glow-cyan'
                : 'cyber-card text-slate-300 hover:text-white border-police-700'
            }`}
          >
            <PlayCircle className="w-4 h-4" />
            <span>Playback Trajectory</span>
          </button>
        )}

      </div>

      {/* Leaflet Map Canvas Container */}
      <div ref={mapContainerRef} className="w-full h-full min-h-[500px] z-0" />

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
      <div className="absolute bottom-4 left-4 z-20 cyber-card rounded-xl p-2.5 border border-police-700/80 text-[11px] font-mono shadow-xl hidden md:block">
        <div className="text-slate-400 text-[10px] uppercase tracking-wider mb-1.5 font-bold">
          Target Legend ({selectedNumbers.length} active)
        </div>
        <div className="max-h-28 overflow-y-auto space-y-1 pr-2">
          {selectedNumbers.map((phone) => {
            const idx = numbers.findIndex(n => (typeof n === 'string' ? n : n.phoneNumber) === phone);
            const color = getColorForIndex(idx !== -1 ? idx : 0);
            return (
              <div key={phone} className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color.hex }}></span>
                <span className="text-slate-200 font-semibold">+91 {phone}</span>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
