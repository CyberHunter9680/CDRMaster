import React, { useState } from 'react';
import {
  FolderKanban,
  Search,
  Plus,
  Radio,
  Calendar,
  User,
  Shield,
  ShieldAlert,
  FileSpreadsheet,
  Trash2,
  ExternalLink,
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export function CasesList({
  cases = [],
  onSelectCase,
  onOpenCreateModal,
  onRefreshCases,
  suspects = []
}) {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const handleDeleteCase = async (e, id, caseNumber) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete Case ${caseNumber} and all its CDR files?`)) {
      try {
        await api.deleteCase(id);
        onRefreshCases();
      } catch (err) {
        alert(err.message || 'Failed to delete case');
      }
    }
  };

  const filteredCases = cases.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const matchNum = (c.caseNumber || '').toLowerCase().includes(q);
      const matchName = (c.caseName || '').toLowerCase().includes(q);
      const matchIO = (c.officerName || '').toLowerCase().includes(q);
      const matchCat = (c.category || '').toLowerCase().includes(q);
      return matchNum || matchName || matchIO || matchCat;
    }

    return true;
  });

  return (
    <div className="max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-fadeIn text-slate-100">
      
      {/* Top Banner */}
      <div className="cyber-card rounded-2xl p-6 border border-police-cyan/30 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 rounded-2xl bg-police-800 text-police-cyan border border-police-cyan/40 shadow-glow-cyan">
            <FolderKanban className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-extrabold text-white tracking-wide">
                Police Investigation Case Files
              </h1>
              <span className="px-2 py-0.5 text-xs font-mono font-bold bg-police-cyan/10 text-police-cyan border border-police-cyan/30 rounded">
                ACTIVE REPOSITORY
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              CALL DETAIL RECORD (CDR) GEOSPATIAL ANALYSIS WORKSPACE
            </p>
          </div>
        </div>

        {/* Action Buttons - Only for Officers */}
        {!isAdmin && (
          <div className="flex items-center space-x-2.5">
            <button
              onClick={onOpenCreateModal}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-extrabold bg-police-cyan text-police-950 hover:bg-cyan-300 transition-all shadow-glow-cyan"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Create Case File</span>
            </button>
          </div>
        )}
      </div>

      {/* Search & Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        
        {/* Search */}
        <div className="relative flex-1 min-w-[280px]">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by case number (e.g. CR-2026), case title, officer name..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-police-900 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan font-mono"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: 'ALL', label: 'All Cases' },
            { id: 'Under Investigation', label: '⏳ Under Investigation' },
            { id: 'Suspect Identified', label: '🚨 Suspect Identified' },
            { id: 'Solved', label: '✅ Solved' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setStatusFilter(item.id)}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                statusFilter === item.id
                  ? 'bg-police-cyan text-police-950 shadow-glow-cyan'
                  : 'bg-police-900 text-slate-300 hover:bg-police-800 border border-police-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

      </div>

      {/* Cases Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCases.length === 0 ? (
          <div className="col-span-full cyber-card rounded-2xl p-12 text-center text-slate-400 border border-police-700">
            <FolderKanban className="w-12 h-12 text-police-700 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-200">No Case Files Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {!isAdmin
                ? 'Create a new police case or load demo investigation data to start analyzing CDR files.'
                : 'No active police cases registered by investigating officers yet.'}
            </p>
            {!isAdmin && (
              <button
                onClick={onOpenCreateModal}
                className="mt-4 inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold bg-police-cyan text-police-950 shadow-glow-cyan hover:bg-cyan-300 transition-all"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Create Your First Case</span>
              </button>
            )}
          </div>
        ) : (
          filteredCases.map((c) => {
            const isSuspectIdentified = c.status === 'Suspect Identified';
            const isSolved = c.status === 'Solved' || c.status === 'Closed';

            return (
              <div
                key={c.id}
                onClick={() => onSelectCase(c.id)}
                className="group relative cyber-card rounded-2xl p-5 border border-police-700 hover:border-police-cyan/70 hover:shadow-glow-cyan transition-all duration-200 cursor-pointer flex flex-col justify-between"
              >
                
                {/* Top Row: Case No, Priority, Status */}
                <div>
                  <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-police-800">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-black text-police-cyan">
                        {c.caseNumber}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                        c.priority === 'Critical'
                          ? 'bg-red-950 text-red-400 border border-red-500/50'
                          : c.priority === 'High'
                          ? 'bg-orange-950 text-orange-400 border border-orange-500/50'
                          : 'bg-blue-950 text-blue-400 border border-blue-500/50'
                      }`}>
                        {c.priority}
                      </span>
                    </div>

                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      isSuspectIdentified
                        ? 'bg-red-950/90 text-red-300 border border-red-500/60 shadow-glow-danger'
                        : isSolved
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/50'
                        : 'bg-amber-950/80 text-amber-300 border border-amber-500/40'
                    }`}>
                      {c.status}
                    </span>
                  </div>

                  {/* Case Name & Description */}
                  <h3 className="text-sm font-extrabold text-white group-hover:text-police-cyan transition-colors line-clamp-1">
                    {c.caseName}
                  </h3>

                  <p className="text-xs text-slate-400 mt-1 line-clamp-2 min-h-[32px]">
                    {c.description || 'No description recorded.'}
                  </p>
                </div>

                {/* Case Metadata */}
                <div className="mt-4 pt-3 border-t border-police-800 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-300">
                    <div className="flex items-center space-x-1.5 truncate">
                      <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{c.officerName || 'Lead Officer'}</span>
                    </div>

                    <div className="flex items-center space-x-1.5 truncate">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{c.incidentDate || 'Recent'}</span>
                    </div>
                  </div>

                  {/* CDR Records & Targets Count Badges */}
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-police-800/60">
                    <div className="flex items-center space-x-3 text-[11px] font-mono">
                      <span className="text-police-cyan font-bold">
                        {c.totalRecords || 0} CDR Records
                      </span>
                      <span className="text-slate-400">
                        {c.uniqueNumbersCount || (c.numbers?.length || 0)} Targets
                      </span>
                    </div>

                    <button
                      onClick={(e) => handleDeleteCase(e, c.id, c.caseNumber)}
                      title="Delete Case File"
                      className="p-1 rounded-lg text-slate-500 hover:text-red-400 hover:bg-police-800 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
