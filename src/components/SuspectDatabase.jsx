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
      <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-white tracking-tight">
                Suspect Watchlist & Registry
              </h1>
              <span className="px-2 py-0.5 text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700 rounded">
                Watchlist
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Cross-case identification and syndication tracking across investigation files
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-900/40 text-center min-w-[120px] shadow-sm">
            <span className="text-rose-300 text-[10px] block font-semibold uppercase">Total Suspects</span>
            <span className="text-xl font-bold text-rose-400 mt-0.5 block">{suspects.length}</span>
          </div>
          <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-900/40 text-center min-w-[120px] shadow-sm">
            <span className="text-amber-300 text-[10px] block font-semibold uppercase">Cross-Case Links</span>
            <span className="text-xl font-bold text-amber-300 mt-0.5 block">
              {suspects.filter(s => (s.casesInvolved || []).length > 1).length}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[280px]">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by phone number, suspect name, alias, case number..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center space-x-1.5 text-xs">
          {[
            { id: 'ALL', label: 'All', activeClass: 'bg-blue-600 text-white' },
            { id: 'CRITICAL', label: 'Critical', activeClass: 'bg-rose-600 text-white' },
            { id: 'HIGH', label: 'High', activeClass: 'bg-orange-600 text-white' },
            { id: 'MEDIUM', label: 'Medium', activeClass: 'bg-amber-600 text-white' },
            { id: 'LOW', label: 'Low', activeClass: 'bg-sky-600 text-white' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setRiskFilter(item.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all shadow-sm ${
                riskFilter === item.id
                  ? `${item.activeClass} shadow-sm`
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Suspects Table */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/70 border-b border-slate-800 text-[11px] uppercase text-slate-400">
            <tr>
              <th className="py-3 px-4">Target Number</th>
              <th className="py-3 px-4">Identity & Alias</th>
              <th className="py-3 px-4">Threat Level</th>
              <th className="py-3 px-4">Associated Cases</th>
              <th className="py-3 px-4">Flagged By</th>
              <th className="py-3 px-4">Investigative Notes</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredSuspects.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center py-12 text-slate-500 text-sm">
                  <Shield className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  No suspects match your search or filter criteria.
                </td>
              </tr>
            ) : (
              filteredSuspects.map((suspect) => {
                const cases = suspect.casesInvolved || [];
                const isCrossCase = cases.length > 1;

                return (
                  <tr key={suspect.id} className="hover:bg-slate-850/60 transition-colors">
                    
                    {/* Phone Number */}
                    <td className="py-3 px-4 font-medium text-white">
                      <div className="flex items-center space-x-2">
                        <span className="text-blue-400 font-semibold">+91 {suspect.phoneNumber}</span>
                        <button
                          onClick={() => handleCopy(suspect.phoneNumber)}
                          title="Copy Number"
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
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
                      <div className="font-semibold text-slate-100">{suspect.name || 'Unknown Suspect'}</div>
                      {suspect.alias && (
                        <div className="text-[11px] text-amber-400 font-medium">
                          "{suspect.alias}"
                        </div>
                      )}
                    </td>

                    {/* Threat Level */}
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-medium uppercase ${
                        suspect.riskLevel === 'Critical'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : suspect.riskLevel === 'High'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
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
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-750 border border-slate-750 text-[11px] text-slate-200 cursor-pointer transition-colors mr-1"
                            title="Click to open case workspace"
                          >
                            <FolderKanban className="w-3 h-3 text-blue-400" />
                            <span>{c.caseNumber}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-slate-400 ml-0.5" />
                          </div>
                        ))}

                        {isCrossCase && (
                          <span className="block text-[10px] text-amber-400 font-medium">
                            Cross-Case Match ({cases.length} Files)
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Flagged By */}
                    <td className="py-3 px-4 text-slate-300">
                      <div className="font-medium text-slate-200">{suspect.flaggedBy || 'Investigation Officer'}</div>
                      <div className="text-[10px] text-slate-400">
                        {suspect.firstFlaggedAt ? new Date(suspect.firstFlaggedAt).toLocaleDateString('en-IN') : 'Recent'}
                      </div>
                    </td>

                    {/* Investigative Notes */}
                    <td className="py-3 px-4 max-w-[280px] text-slate-300 text-[11px]">
                      <p className="line-clamp-2 text-slate-300" title={suspect.notes}>
                        {suspect.notes || 'No specific field notes recorded.'}
                      </p>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleRemove(suspect.id, suspect.phoneNumber)}
                        title="Remove from watchlist"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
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
