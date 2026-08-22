import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Phone,
  Search,
  CheckSquare,
  Square,
  MoreVertical,
  UserCheck,
  ShieldAlert,
  ListFilter,
  Eye,
  EyeOff,
  Clock,
  Radio,
  Copy,
  Check,
  Zap,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { getColorForIndex } from '../utils/colorPalette';

export function NumberList({
  numbers = [],
  totalNumbersCount = 0,
  selectedNumbers = [],
  onToggleNumber,
  onSelectAll,
  onDeselectAll,
  onSelectTop,
  onMarkSuspect,
  onViewCallLogs,
  onFocusNumberOnMap,
  suspects = [],
  searchQuery = '',
  onSearchChange,
  currentPage = 1,
  pageSize = 100,
  onPageChange,
  loading = false
}) {
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [activeMenuNumber, setActiveMenuNumber] = useState(null);
  const [copiedNum, setCopiedNum] = useState(null);
  const menuRef = useRef(null);

  // Debounce search update
  useEffect(() => {
    const handler = setTimeout(() => {
      if (onSearchChange && localSearch !== searchQuery) {
        onSearchChange(localSearch);
      }
    }, 250);
    return () => clearTimeout(handler);
  }, [localSearch]);

  // Close 3-dots menu on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setActiveMenuNumber(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCopy = (num) => {
    navigator.clipboard.writeText(num);
    setCopiedNum(num);
    setTimeout(() => setCopiedNum(null), 2000);
    setActiveMenuNumber(null);
  };

  // Fast suspect map lookup for O(1) time
  const suspectMap = useMemo(() => {
    const map = new Map();
    suspects.forEach(s => {
      const clean = (s.phoneNumber || '').replace(/[^0-9]/g, '').slice(-10);
      if (clean) map.set(clean, s);
    });
    return map;
  }, [suspects]);

  const totalPages = Math.ceil((totalNumbersCount || numbers.length) / pageSize) || 1;

  return (
    <div className="flex flex-col h-full cyber-card rounded-xl border border-police-700/80 shadow-xl overflow-hidden text-slate-100">
      
      {/* Header */}
      <div className="p-3.5 bg-police-900/90 border-b border-police-700/80 flex flex-col space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-police-cyan animate-pulse"></div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Target Numbers ({totalNumbersCount > 0 ? totalNumbersCount.toLocaleString() : numbers.length})
              </h3>
              <p className="text-[10px] text-police-cyan font-mono font-medium">
                HIGH-SCALE CDR ACCELERATOR (200K+ READY)
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 text-[11px]">
            <button
              onClick={() => onSelectTop ? onSelectTop(10) : onSelectAll()}
              className="px-2 py-1 rounded bg-police-800 hover:bg-police-700 text-police-cyan hover:text-white transition-colors font-mono font-bold"
              title="Show Top 10 High Frequency Targets"
            >
              Top 10
            </button>
            <button
              onClick={onSelectAll}
              className="px-2 py-1 rounded bg-police-800 hover:bg-police-700 text-slate-300 hover:text-white transition-colors"
            >
              All
            </button>
            <button
              onClick={onDeselectAll}
              className="px-2 py-1 rounded bg-police-800 hover:bg-police-700 text-slate-300 hover:text-white transition-colors"
            >
              None
            </button>
          </div>
        </div>

        {/* Instant Search Bar */}
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search 200,000+ numbers..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-police-950/80 border border-police-700/80 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan font-mono"
          />
          {localSearch && (
            <button
              onClick={() => setLocalSearch('')}
              className="absolute right-2.5 top-2 text-[10px] text-slate-400 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Numbers List */}
      <div className="flex-1 overflow-y-auto divide-y divide-police-800/60 p-2 space-y-1.5 custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-48 space-y-2 text-slate-400">
            <div className="w-6 h-6 border-2 border-police-cyan border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-mono text-police-cyan">Querying Big Data Index...</p>
          </div>
        ) : numbers.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center p-4 text-slate-400">
            <Phone className="w-8 h-8 text-police-700 mb-2" />
            <p className="text-xs font-medium">No mobile numbers found</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {localSearch ? 'Try a different search term' : 'Upload a CDR file to parse numbers'}
            </p>
          </div>
        ) : (
          numbers.map((item, index) => {
            const phone = typeof item === 'string' ? item : item.phoneNumber;
            const stats = typeof item === 'object' ? item : null;
            const globalIndex = (currentPage - 1) * pageSize + index;
            const color = getColorForIndex(globalIndex);
            const isSelected = selectedNumbers.includes(phone);
            
            const cleanPhone = (phone || '').replace(/[^0-9]/g, '').slice(-10);
            const suspectInfo = suspectMap.get(cleanPhone);

            return (
              <div
                key={phone}
                className={`group relative rounded-xl p-3 border transition-all duration-150 ${
                  isSelected
                    ? 'bg-police-900/80 border-police-600/80 shadow-md'
                    : 'bg-police-950/40 border-police-800/40 opacity-75 hover:opacity-100 hover:bg-police-900/40'
                }`}
              >
                {/* Top Row: Checkbox, Color Dot, Phone Number, 3-Dots */}
                <div className="flex items-center justify-between">
                  
                  {/* Left: Checkbox & Number */}
                  <div
                    onClick={() => onToggleNumber(phone)}
                    className="flex items-center space-x-2.5 cursor-pointer flex-1 min-w-0"
                  >
                    {/* Visual Color Pill Indicator & Checkbox */}
                    <div
                      className="w-5 h-5 rounded-md flex items-center justify-center transition-transform group-hover:scale-105 flex-shrink-0"
                      style={{
                        backgroundColor: isSelected ? color.hex : 'rgba(30, 41, 59, 0.6)',
                        border: `1.5px solid ${color.hex}`
                      }}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-police-950 stroke-[3]" />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-1.5 flex-wrap">
                        <span className="font-mono text-xs font-bold text-white tracking-wider truncate">
                          +91 {phone}
                        </span>

                        {/* Color Tag Badge */}
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.2 rounded font-mono uppercase"
                          style={{
                            backgroundColor: `${color.hex}22`,
                            color: color.hex,
                            border: `1px solid ${color.hex}55`
                          }}
                        >
                          #{globalIndex + 1}
                        </span>
                      </div>

                      {/* Flagged Suspect Tag if marked */}
                      {suspectInfo && (
                        <div className="mt-1 flex items-center space-x-1">
                          <span className="inline-flex items-center px-1.5 py-0.2 text-[9px] font-extrabold tracking-wide uppercase bg-red-950/90 text-red-400 border border-red-500/60 rounded shadow-glow-danger">
                            <ShieldAlert className="w-2.5 h-2.5 mr-1 text-red-400 animate-pulse" />
                            SUSPECT: {suspectInfo.name || suspectInfo.alias || 'FLAGGED'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Three Dots Action Menu */}
                  <div className="relative flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenuNumber(activeMenuNumber === phone ? null : phone);
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-police-800 transition-colors"
                      title="Actions"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {/* Popover Menu */}
                    {activeMenuNumber === phone && (
                      <div
                        ref={menuRef}
                        className="absolute right-0 top-6 z-50 w-48 cyber-card-glow rounded-xl border border-police-cyan/40 p-1.5 shadow-2xl animate-fadeIn text-xs"
                      >
                        <button
                          onClick={() => {
                            setActiveMenuNumber(null);
                            onMarkSuspect(phone, stats);
                          }}
                          className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-lg text-left text-red-400 hover:bg-red-950/60 font-semibold transition-colors"
                        >
                          <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                          <span>{suspectInfo ? 'Update Suspect' : 'Mark as Suspect'}</span>
                        </button>

                        <button
                          onClick={() => {
                            setActiveMenuNumber(null);
                            onViewCallLogs(phone);
                          }}
                          className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-lg text-left text-slate-200 hover:bg-police-800 transition-colors"
                        >
                          <Clock className="w-3.5 h-3.5 text-police-cyan" />
                          <span>View Call Logs</span>
                        </button>

                        <button
                          onClick={() => {
                            setActiveMenuNumber(null);
                            onFocusNumberOnMap(phone);
                          }}
                          className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-lg text-left text-slate-200 hover:bg-police-800 transition-colors"
                        >
                          <Radio className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Focus On Map</span>
                        </button>

                        <button
                          onClick={() => handleCopy(phone)}
                          className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-lg text-left text-slate-300 hover:bg-police-800 transition-colors"
                        >
                          {copiedNum === phone ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400 font-semibold">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-400" />
                              <span>Copy Number</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                </div>

                {/* Bottom Row: Call Stats */}
                {stats && (
                  <div className="mt-2 pt-2 border-t border-police-800/80 grid grid-cols-3 gap-1 text-[10px] text-slate-400 font-mono">
                    <div>
                      <span className="text-slate-500 block">CALLS</span>
                      <span className="text-slate-200 font-bold">{stats.totalCalls || 0}</span>
                      <span className="text-[9px] text-slate-500 ml-1">({stats.incomingCalls || 0} In / {stats.outgoingCalls || 0} Out)</span>
                    </div>

                    <div>
                      <span className="text-slate-500 block">DURATION</span>
                      <span className="text-slate-200 font-bold">
                        {Math.floor((stats.totalDurationSec || 0) / 60)}m {(stats.totalDurationSec || 0) % 60}s
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block">TOWERS</span>
                      <span className="text-slate-200 font-bold">
                        {stats.uniqueTowersCount || (stats.uniqueTowers ? (stats.uniqueTowers.size || stats.uniqueTowers.length) : 1)} Sites
                      </span>
                    </div>
                  </div>
                )}

              </div>
            );
          })
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && onPageChange && (
        <div className="px-3 py-2 bg-police-950/90 border-t border-police-800/80 flex items-center justify-between text-xs font-mono">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="flex items-center space-x-1 px-2 py-1 rounded bg-police-800 hover:bg-police-700 disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>

          <span className="text-slate-400 text-[11px]">
            Page <span className="text-police-cyan font-bold">{currentPage}</span> of {totalPages}
          </span>

          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="flex items-center space-x-1 px-2 py-1 rounded bg-police-800 hover:bg-police-700 disabled:opacity-30 transition-colors"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Footer Info */}
      <div className="p-2.5 bg-police-950/90 border-t border-police-700/80 text-[10px] text-slate-400 font-mono flex items-center justify-between">
        <span>Selected on Map: <span className="text-police-cyan font-bold">{selectedNumbers.length}</span></span>
        <span className="text-slate-400">Checkbox toggles route</span>
      </div>

    </div>
  );
}
