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
      <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20">
            <FolderKanban className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-white tracking-tight">
                Investigation Cases
              </h1>
              <span className="px-2 py-0.5 text-xs font-semibold bg-blue-950/70 text-blue-300 border border-blue-800/50 rounded-md">
                Active Directory
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Call Detail Record (CDR) surveillance, tower movement tracking & suspect linkages
            </p>
          </div>
        </div>

        {/* Action Buttons - Only for Officers */}
        {!isAdmin && (
          <div className="flex items-center space-x-2.5">
            <button
              onClick={onOpenCreateModal}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create New Case File</span>
            </button>
          </div>
        )}
      </div>

      {/* QUICK STATUS METRICS STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Cases</span>
            <div className="text-xl font-bold text-white mt-0.5">{cases.length}</div>
          </div>
          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
            <FolderKanban className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-slate-900/80 p-3.5 rounded-xl border border-amber-900/30 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Under Investigation</span>
            <div className="text-xl font-bold text-amber-300 mt-0.5">
              {cases.filter(c => c.status === 'Under Investigation').length}
            </div>
          </div>
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-slate-900/80 p-3.5 rounded-xl border border-rose-900/30 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">Suspect Identified</span>
            <div className="text-xl font-bold text-rose-400 mt-0.5">
              {cases.filter(c => c.status === 'Suspect Identified').length}
            </div>
          </div>
          <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
            <ShieldAlert className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-slate-900/80 p-3.5 rounded-xl border border-emerald-900/30 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">Solved / Closed</span>
            <div className="text-xl font-bold text-emerald-300 mt-0.5">
              {cases.filter(c => c.status === 'Solved' || c.status === 'Closed').length}
            </div>
          </div>
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
            <CheckCircle className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        
        {/* Search */}
        <div className="relative flex-1 min-w-[280px]">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by case number, case title, investigating officer..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: 'ALL', label: 'All Cases' },
            { id: 'Under Investigation', label: 'Under Investigation' },
            { id: 'Suspect Identified', label: 'Suspect Identified' },
            { id: 'Solved', label: 'Solved' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setStatusFilter(item.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                statusFilter === item.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

      </div>

      {/* Cases Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCases.length === 0 ? (
          <div className="col-span-full bg-slate-900 rounded-xl p-12 text-center text-slate-400 border border-slate-800">
            <FolderKanban className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-200">No Case Files Found</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {!isAdmin
                ? 'Create a new case file to start uploading and analyzing CDR records.'
                : 'No investigation cases registered yet.'}
            </p>
            {!isAdmin && (
              <button
                onClick={onOpenCreateModal}
                className="mt-4 inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-blue-600 text-white hover:bg-blue-500 transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Create Case</span>
              </button>
            )}
          </div>
        ) : (
          filteredCases.map((c) => {
            const isSuspectIdentified = c.status === 'Suspect Identified';
            const isSolved = c.status === 'Solved' || c.status === 'Closed';

            // Category color mapper
            const cat = (c.category || '').toLowerCase();
            let catColor = 'bg-blue-950/60 text-blue-300 border-blue-800/50';
            if (cat.includes('cyber')) catColor = 'bg-purple-950/60 text-purple-300 border-purple-800/50';
            else if (cat.includes('narcotic') || cat.includes('drug')) catColor = 'bg-amber-950/60 text-amber-300 border-amber-800/50';
            else if (cat.includes('homicide') || cat.includes('murder')) catColor = 'bg-rose-950/60 text-rose-300 border-rose-800/50';
            else if (cat.includes('kidnap')) catColor = 'bg-orange-950/60 text-orange-300 border-orange-800/50';

            const borderStatusClass = isSuspectIdentified
              ? 'border-l-4 border-l-rose-500'
              : isSolved
              ? 'border-l-4 border-l-emerald-500'
              : 'border-l-4 border-l-amber-500';

            return (
              <div
                key={c.id}
                onClick={() => onSelectCase(c.id)}
                className={`group relative bg-slate-900 rounded-xl p-5 border border-slate-800 ${borderStatusClass} hover:border-slate-700 hover:bg-slate-850 transition-all duration-150 cursor-pointer flex flex-col justify-between shadow-sm`}
              >
                
                {/* Top Row: Case No, Priority, Status */}
                <div>
                  <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800/80">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-blue-400">
                        {c.caseNumber}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        c.priority === 'Critical'
                          ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          : c.priority === 'High'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                      }`}>
                        {c.priority}
                      </span>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-semibold ${
                      isSuspectIdentified
                        ? 'bg-rose-950/80 text-rose-300 border border-rose-800'
                        : isSolved
                        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                        : 'bg-amber-950/80 text-amber-300 border border-amber-800'
                    }`}>
                      {c.status}
                    </span>
                  </div>

                  {/* Case Name & Category */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-1">
                        {c.caseName}
                      </h3>
                      {c.category && (
                        <span className={`text-[10px] px-2 py-0.5 rounded font-medium border flex-shrink-0 ${catColor}`}>
                          {c.category}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 min-h-[32px] leading-relaxed">
                      {c.description || 'No detailed case notes provided.'}
                    </p>
                  </div>
                </div>

                {/* Case Metadata */}
                <div className="mt-4 pt-3 border-t border-slate-800 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                    <div className="flex items-center space-x-1.5 truncate">
                      <User className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                      <span className="truncate font-medium">{c.officerName || 'Lead Officer'}</span>
                    </div>

                    <div className="flex items-center space-x-1.5 truncate">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{c.incidentDate || 'Recent'}</span>
                    </div>
                  </div>

                  {/* CDR Records & Targets Count Badges */}
                  <div className="flex items-center justify-between text-xs pt-2.5 border-t border-slate-800">
                    <div className="flex items-center space-x-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-blue-950/60 text-blue-300 border border-blue-800/50 font-semibold">
                        {(c.totalRecords || 0).toLocaleString()} CDR Rows
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-medium">
                        {c.uniqueNumbersCount || (c.numbers?.length || 0)} Targets
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={(e) => handleDeleteCase(e, c.id, c.caseNumber)}
                        title="Delete Case File"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center space-x-1 text-[11px] text-blue-400 font-semibold group-hover:translate-x-0.5 transition-transform">
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </div>
                    </div>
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
