import React, { useState } from 'react';
import {
  Users,
  Search,
  ShieldAlert,
  FolderKanban,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
  Shield,
  Activity
} from 'lucide-react';
import { api } from '../utils/api';

export function SuspectDatabase({ suspects = [], onSelectCase, onRefreshSuspects }) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [copiedNum, setCopiedNum] = useState(null);

  const handleCopy = (num) => {
    navigator.clipboard.writeText(num);
    setCopiedNum(num);
    setTimeout(() => setCopiedNum(null), 2000);
  };

  const handleRemove = async (id, phone) => {
    if (window.confirm(`Are you sure you want to remove suspect +91 ${phone} from the central watchlist?`)) {
      try {
        await api.removeSuspect(id);
        onRefreshSuspects();
      } catch (err) {
        alert(err.message || 'Failed to remove suspect');
      }
    }
  };

  const filteredSuspects = suspects.filter((s) => {
    if (riskFilter !== 'ALL' && s.riskLevel?.toUpperCase() !== riskFilter) {
      return false;
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      const matchPhone = (s.phoneNumber || '').toLowerCase().includes(q);
      const matchName = (s.name || '').toLowerCase().includes(q);
      const matchAlias = (s.alias || '').toLowerCase().includes(q);
      const matchCase = (s.casesInvolved || []).some(
        c => (c.caseNumber || '').toLowerCase().includes(q) || (c.caseName || '').toLowerCase().includes(q)
      );
      return matchPhone || matchName || matchAlias || matchCase;
    }

    return true;
  });

  return (
    <div className="max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-fadeIn text-slate-100">
      
      {/* Header Banner */}
      <div className="cyber-card-glow rounded-2xl p-6 border border-red-500/40 shadow-glow-danger flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 rounded-2xl bg-red-950 text-red-400 border border-red-500/50 shadow-glow-danger">
            <ShieldAlert className="w-8 h-8 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-extrabold text-white tracking-wide">
                Central Suspect Intelligence Database
              </h1>
              <span className="px-2 py-0.5 text-xs font-mono font-bold bg-red-950 text-red-400 border border-red-500/40 rounded">
                LIVE REPOSITORY
              </span>
            </div>
            <p className="text-xs text-slate-300 font-mono mt-0.5">
              AUTOMATIC CROSS-CASE INTELLIGENCE & SYNDICATE LINK DETECTION
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 font-mono text-xs">
          <div className="p-3 rounded-xl bg-police-950/80 border border-police-700 text-center min-w-[110px]">
            <span className="text-slate-400 text-[10px] block font-sans">TOTAL SUSPECTS</span>
            <span className="text-lg font-black text-red-400">{suspects.length}</span>
          </div>
          <div className="p-3 rounded-xl bg-police-950/80 border border-police-700 text-center min-w-[110px]">
            <span className="text-slate-400 text-[10px] block font-sans">CROSS-CASE LINKS</span>
            <span className="text-lg font-black text-amber-400">
              {suspects.filter(s => (s.casesInvolved || []).length > 1).length}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[280px]">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by phone number, suspect name, alias, case number..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-police-900 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan font-mono"
          />
        </div>

        <div className="flex items-center space-x-1 text-xs">
          {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((risk) => (
            <button
              key={risk}
              onClick={() => setRiskFilter(risk)}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition-all ${
                riskFilter === risk
                  ? 'bg-police-cyan text-police-950 shadow-glow-cyan'
                  : 'bg-police-900 text-slate-300 hover:bg-police-800 border border-police-700'
              }`}
            >
              {risk}
            </button>
          ))}
        </div>
      </div>

      {/* Suspects Table */}
      <div className="cyber-card rounded-2xl border border-police-700/80 shadow-2xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-police-900/90 border-b border-police-700 text-[11px] font-mono uppercase text-slate-400">
            <tr>
              <th className="py-3 px-4">Suspect / Target Number</th>
              <th className="py-3 px-4">Identity & Alias</th>
              <th className="py-3 px-4">Threat Level</th>
              <th className="py-3 px-4">Associated Cases</th>
              <th className="py-3 px-4">Flagged By</th>
              <th className="py-3 px-4">Investigative Notes</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-police-800/60">
            {filteredSuspects.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center py-12 text-slate-500 text-sm">
                  <Shield className="w-8 h-8 text-police-700 mx-auto mb-2" />
                  No suspects match your search or filter criteria.
                </td>
              </tr>
            ) : (
              filteredSuspects.map((suspect) => {
                const cases = suspect.casesInvolved || [];
                const isCrossCase = cases.length > 1;

                return (
                  <tr key={suspect.id} className="hover:bg-police-900/40 transition-colors">
                    
                    {/* Phone Number */}
                    <td className="py-3 px-4 font-mono font-bold text-white">
                      <div className="flex items-center space-x-2">
                        <span className="text-police-cyan font-bold">+91 {suspect.phoneNumber}</span>
                        <button
                          onClick={() => handleCopy(suspect.phoneNumber)}
                          title="Copy Number"
                          className="p-1 rounded hover:bg-police-800 text-slate-400 hover:text-white"
                        >
                          {copiedNum === suspect.phoneNumber ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Identity & Alias */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-100">{suspect.name || 'Unknown Suspect'}</div>
                      {suspect.alias && (
                        <div className="text-[11px] text-amber-300 font-mono">
                          "{suspect.alias}"
                        </div>
                      )}
                    </td>

                    {/* Threat Level */}
                    <td className="py-3 px-4 font-mono">
                      <span className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                        suspect.riskLevel === 'Critical'
                          ? 'bg-red-950 text-red-400 border border-red-500/50 shadow-glow-danger'
                          : suspect.riskLevel === 'High'
                          ? 'bg-orange-950 text-orange-400 border border-orange-500/50'
                          : 'bg-amber-950 text-amber-400 border border-amber-500/50'
                      }`}>
                        {suspect.riskLevel || 'High'}
                      </span>
                    </td>

                    {/* Associated Cases */}
                    <td className="py-3 px-4">
                      <div className="space-y-1.5">
                        {cases.map((c, idx) => (
                          <div
                            key={idx}
                            onClick={() => c.caseId && onSelectCase(c.caseId)}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-police-800/80 hover:bg-police-700 border border-police-600 text-[11px] font-mono text-slate-200 cursor-pointer transition-colors mr-1"
                            title="Click to open case workspace"
                          >
                            <FolderKanban className="w-3 h-3 text-police-cyan" />
                            <span>{c.caseNumber}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-slate-400 ml-0.5" />
                          </div>
                        ))}

                        {isCrossCase && (
                          <span className="block text-[10px] font-mono text-amber-400 font-bold">
                            ⚠️ Cross-Case Match ({cases.length} Files)
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Flagged By */}
                    <td className="py-3 px-4 text-slate-300">
                      <div className="font-semibold text-slate-200">{suspect.flaggedBy || 'Investigation Officer'}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {suspect.firstFlaggedAt ? new Date(suspect.firstFlaggedAt).toLocaleDateString('en-IN') : 'Recent'}
                      </div>
                    </td>

                    {/* Investigative Notes */}
                    <td className="py-3 px-4 max-w-[280px] text-slate-300 text-[11px]">
                      <p className="line-clamp-2 italic text-slate-300" title={suspect.notes}>
                        {suspect.notes || 'No specific field notes recorded.'}
                      </p>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleRemove(suspect.id, suspect.phoneNumber)}
                        title="Remove from watchlist"
                        className="p-1.5 rounded-lg bg-police-800 hover:bg-red-950 text-slate-400 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>

                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
