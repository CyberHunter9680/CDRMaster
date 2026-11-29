import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  MessageSquare,
  Clock,
  Radio,
  MapPin,
  FileSpreadsheet,
  ShieldAlert,
  Copy,
  Check,
  Filter,
  X,
  ArrowUpDown,
  Zap,
  Globe,
  ChevronRight
} from 'lucide-react';
import { api } from '../utils/api';

export function BPartyPanel({
  caseId,
  selectedNumbers = [],
  activeBPartyFilter = null,
  onSelectBPartyForMap,
  onViewCallLogs,
  onMarkSuspect,
  suspects = []
}) {
  const [bParties, setBParties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('calls'); // 'calls' | 'duration' | 'recent' | 'provider'
  const [stats, setStats] = useState({ totalCount: 0, totalInteractions: 0, totalDuration: 0 });
  const [copiedNum, setCopiedNum] = useState(null);

  // Fast suspect map lookup
  const suspectMap = useMemo(() => {
    const map = new Map();
    suspects.forEach(s => {
      const clean = (s.phoneNumber || '').replace(/[^0-9]/g, '').slice(-10);
      if (clean) map.set(clean, s);
    });
    return map;
  }, [suspects]);

  // Fetch B-parties when caseId, selectedNumbers, search, or sortBy changes
  const fetchBParties = async () => {
    if (!caseId) return;
    try {
      setLoading(true);
      const res = await api.getBParties(caseId, {
        aParties: selectedNumbers,
        search,
        sortBy,
        limit: 200,
        offset: 0
      });
      if (res.success) {
        setBParties(res.bParties || []);
        setStats({
          totalCount: res.totalCount || 0,
          totalInteractions: res.totalInteractions || 0,
          totalDuration: res.totalDuration || 0
        });
      }
    } catch (err) {
      console.error('Error fetching B-parties:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBParties();
    }, 200);
    return () => clearTimeout(timer);
  }, [caseId, selectedNumbers.join(','), search, sortBy]);

  const handleCopy = (num) => {
    navigator.clipboard.writeText(num);
    setCopiedNum(num);
    setTimeout(() => setCopiedNum(null), 1800);
  };

  const formatDuration = (secs) => {
    if (!secs || secs <= 0) return '0s';
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    if (mins < 60) return `${mins}m ${remainingSecs > 0 ? `${remainingSecs}s` : ''}`;
    const hrs = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return `${hrs}h ${remainingMins}m`;
  };

  const formatTimestamp = (ts) => {
    if (!ts) return 'N/A';
    try {
      const d = new Date(ts);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return ts;
    }
  };

  // Telecom operator pill styling
  const getOperatorStyle = (provider = '', operator = '') => {
    const text = `${provider} ${operator}`.toUpperCase();
    if (text.includes('JIO')) {
      return 'bg-blue-950/80 text-blue-300 border-blue-500/40';
    }
    if (text.includes('AIRTEL')) {
      return 'bg-red-950/80 text-red-300 border-red-500/40';
    }
    if (text.includes('VI') || text.includes('VODAFONE') || text.includes('IDEA')) {
      return 'bg-amber-950/80 text-amber-300 border-amber-500/40';
    }
    if (text.includes('BSNL')) {
      return 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40';
    }
    return 'bg-slate-800 text-slate-300 border-slate-700';
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-xl border border-slate-800 shadow-sm overflow-hidden text-slate-100">
      
      {/* HEADER BAR */}
      <div className="p-3 bg-slate-900 border-b border-slate-800 flex flex-col space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-slate-200">
              B-Party Contacts ({stats.totalCount.toLocaleString()})
            </h3>
            <p className="text-[11px] text-slate-400">
              {selectedNumbers.length > 0
                ? `Frequent contacts for ${selectedNumbers.length} selected lines`
                : 'All contacts in case'}
            </p>
          </div>

          {activeBPartyFilter && (
            <button
              onClick={() => onSelectBPartyForMap(null)}
              className="flex items-center space-x-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-750 text-[10px] font-medium text-slate-300 hover:bg-slate-700 transition-colors"
              title="Clear Map Filter"
            >
              <X className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* QUICK STATS CARDS */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-xl bg-blue-950/30 border border-blue-900/40 shadow-sm">
            <div className="text-[10px] uppercase font-semibold text-blue-300">Contacts</div>
            <div className="text-sm font-bold text-blue-400 mt-0.5">{stats.totalCount}</div>
          </div>
          <div className="p-2 rounded-xl bg-emerald-950/30 border border-emerald-900/40 shadow-sm">
            <div className="text-[10px] uppercase font-semibold text-emerald-300">Total Calls</div>
            <div className="text-sm font-bold text-emerald-400 mt-0.5">{stats.totalInteractions.toLocaleString()}</div>
          </div>
          <div className="p-2 rounded-xl bg-amber-950/30 border border-amber-900/40 shadow-sm">
            <div className="text-[10px] uppercase font-semibold text-amber-300">Duration</div>
            <div className="text-sm font-bold text-amber-300 mt-0.5">{formatDuration(stats.totalDuration)}</div>
          </div>
        </div>

        {/* SEARCH & SORT TOOLBAR */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts, operator..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-950 border border-slate-750 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-2 py-1.5 text-[11px] font-medium rounded-lg bg-slate-950 border border-slate-750 text-slate-300 focus:outline-none focus:border-blue-500"
            title="Sort B-Parties by"
          >
            <option value="calls">Most Calls</option>
            <option value="duration">Duration</option>
            <option value="recent">Most Recent</option>
            <option value="provider">Operator</option>
          </select>
        </div>

        {/* ACTIVE FILTER BANNER */}
        {activeBPartyFilter && (
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-blue-600/10 border border-blue-500/30 text-xs">
            <div className="flex items-center space-x-1.5 text-blue-400 font-medium truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Map filtered: +91 {activeBPartyFilter}</span>
            </div>
            <button
              onClick={() => onSelectBPartyForMap(null)}
              className="text-blue-400 hover:text-white text-[10px] underline ml-2 shrink-0"
            >
              Show All
            </button>
          </div>
        )}
      </div>

      {/* B-PARTY CARDS LIST */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 divide-y divide-slate-800">
        {loading && bParties.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-400 text-xs">
            <div className="w-5 h-5 rounded-full border-2 border-blue-500 border-t-transparent animate-spin mb-2"></div>
            <span>Loading contacts...</span>
          </div>
        ) : bParties.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-400 text-xs text-center p-4">
            <Users className="w-8 h-8 mb-2 text-slate-600" />
            <p className="font-semibold text-slate-300">No B-Party records found</p>
            <p className="text-[11px] text-slate-500 mt-1">
              {search ? 'Try adjusting your search criteria' : 'Select target numbers or upload CDR files.'}
            </p>
          </div>
        ) : (
          bParties.map((b) => {
            const isFilteredOnMap = activeBPartyFilter === b.phoneNumber;
            const clean = (b.phoneNumber || '').replace(/[^0-9]/g, '').slice(-10);
            const suspect = suspectMap.get(clean);

            return (
              <div
                key={b.phoneNumber}
                className={`pt-2 rounded-lg transition-colors p-2.5 border ${
                  isFilteredOnMap
                    ? 'bg-blue-600/10 border-blue-500/50 shadow-sm'
                    : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/60 hover:border-slate-700'
                }`}
              >
                {/* TOP ROW: NUMBER, SUSPECT BADGE, COPY */}
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-semibold text-slate-100">
                      +91 {b.phoneNumber}
                    </span>

                    {/* COPY BUTTON */}
                    <button
                      onClick={() => handleCopy(b.phoneNumber)}
                      className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                      title="Copy Number"
                    >
                      {copiedNum === b.phoneNumber ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  {/* SUSPECT BADGE */}
                  {suspect ? (
                    <span className="flex items-center space-x-1 px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-medium">
                      <ShieldAlert className="w-2.5 h-2.5 text-rose-400" />
                      <span>{suspect.riskLevel || 'SUSPECT'}</span>
                    </span>
                  ) : null}
                </div>

                {/* TELECOM OPERATOR & CIRCLE BADGE */}
                {(b.provider || b.circle || b.operator) && (
                  <div className="flex items-center flex-wrap gap-1.5 mb-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-medium border ${getOperatorStyle(
                        b.provider,
                        b.operator
                      )}`}
                      title={`Provider: ${b.provider || b.operator}`}
                    >
                      {b.provider || `${b.operator || 'Telecom'} • ${b.circle || 'India'}`}
                    </span>
                    {b.towersCount > 0 && (
                      <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                        <Radio className="w-2.5 h-2.5 text-slate-400" />
                        <span>{b.towersCount} Towers</span>
                      </span>
                    )}
                  </div>
                )}

                {/* METRICS ROW */}
                <div className="grid grid-cols-4 gap-1 text-center py-1.5 bg-slate-950/60 rounded-md border border-slate-800/80 text-[10px] mb-2">
                  <div>
                    <div className="text-slate-400">Total</div>
                    <div className="font-semibold text-white text-xs">{b.totalCalls}</div>
                  </div>
                  <div>
                    <div className="text-blue-400 flex items-center justify-center space-x-0.5">
                      <PhoneOutgoing className="w-2.5 h-2.5" />
                      <span>Out</span>
                    </div>
                    <div className="font-medium text-blue-300">{b.outCalls}</div>
                  </div>
                  <div>
                    <div className="text-emerald-400 flex items-center justify-center space-x-0.5">
                      <PhoneIncoming className="w-2.5 h-2.5" />
                      <span>In</span>
                    </div>
                    <div className="font-medium text-emerald-300">{b.inCalls}</div>
                  </div>
                  <div>
                    <div className="text-amber-400 flex items-center justify-center space-x-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      <span>Duration</span>
                    </div>
                    <div className="font-medium text-amber-300">{formatDuration(b.totalDuration)}</div>
                  </div>
                </div>

                {/* TIMESTAMPS INFO */}
                <div className="flex items-center justify-between text-[10px] text-slate-400 mb-2 px-1">
                  <span>First: <strong className="text-slate-300 font-medium">{formatTimestamp(b.firstSeen)}</strong></span>
                  <span>Last: <strong className="text-slate-300 font-medium">{formatTimestamp(b.lastSeen)}</strong></span>
                </div>

                {/* ACTION BUTTONS */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-800 gap-1.5">
                  {/* FILTER ON MAP BUTTON */}
                  <button
                    onClick={() => onSelectBPartyForMap(isFilteredOnMap ? null : b.phoneNumber)}
                    className={`flex-1 flex items-center justify-center space-x-1 py-1 px-2 rounded-md text-[10px] font-medium transition-colors ${
                      isFilteredOnMap
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700'
                    }`}
                    title={isFilteredOnMap ? 'Clear filter from map' : 'Show only this contact on the map'}
                  >
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>{isFilteredOnMap ? 'Active' : 'Filter Map'}</span>
                  </button>

                  {/* VIEW CALL LOGS */}
                  <button
                    onClick={() => onViewCallLogs(b.phoneNumber)}
                    className="flex-1 flex items-center justify-center space-x-1 py-1 px-2 rounded-md bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 text-[10px] font-medium transition-colors"
                    title="View line-by-line call records"
                  >
                    <FileSpreadsheet className="w-3 h-3 shrink-0 text-blue-400" />
                    <span>Logs</span>
                  </button>

                  {/* FLAG SUSPECT */}
                  <button
                    onClick={() => onMarkSuspect(b.phoneNumber)}
                    className={`flex items-center justify-center py-1 px-2 rounded-md border text-[10px] font-medium transition-colors ${
                      suspect
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20'
                        : 'bg-slate-800 hover:bg-slate-750 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                    title={suspect ? 'Update suspect profile' : 'Tag this contact as a suspect'}
                  >
                    <ShieldAlert className="w-3 h-3 text-rose-400" />
                  </button>
                </div>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
