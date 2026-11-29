import React from 'react';
import { ShieldAlert, AlertTriangle, X, ArrowRight, FolderKanban, User, Calendar, ExternalLink } from 'lucide-react';

export function MatchAlertModal({ isOpen, onClose, matches = [], onInspectCase }) {
  if (!isOpen || !matches || matches.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm text-slate-100">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-rose-950/50 text-rose-400 border border-rose-800/60">
              <ShieldAlert className="w-6 h-6 text-rose-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 text-xs font-semibold uppercase bg-rose-950/60 text-rose-300 border border-rose-800/50 rounded-md">
                  Cross-Case Alert
                </span>
                <span className="text-xs text-slate-400">
                  {matches.length} match{matches.length > 1 ? 'es' : ''} detected
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-100 tracking-tight mt-1">
                Cross-Case Suspect Match Detected
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Subtitle Banner */}
        <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-900/50 mb-5 text-xs text-slate-300 leading-relaxed flex items-start space-x-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-slate-100">
              The newly uploaded CDR records contain phone numbers already flagged in other investigation cases.
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Review case linkages, suspect notes, and officer contacts below.
            </p>
          </div>
        </div>

        {/* List of Matched Suspects */}
        <div className="max-h-96 overflow-y-auto space-y-4 pr-1">
          {matches.map((match, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/80 shadow-sm text-xs space-y-3"
            >
              {/* Target Phone Number & Risk Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-700/60">
                <div className="flex items-center space-x-2">
                  <span className="text-base font-bold text-blue-400">
                    +91 {match.phoneNumber}
                  </span>
                  {match.alias && (
                    <span className="px-2 py-0.5 text-[11px] font-medium bg-amber-950/40 text-amber-300 border border-amber-800/40 rounded">
                      Alias: "{match.alias}"
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-xs text-slate-400">Threat Level:</span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                    match.riskLevel === 'Critical'
                      ? 'bg-rose-950/80 text-rose-300 border border-rose-800'
                      : 'bg-amber-950/80 text-amber-300 border border-amber-800'
                  }`}>
                    {match.riskLevel || 'High'}
                  </span>
                </div>
              </div>

              {/* Suspect Identity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300">
                <div>
                  <span className="text-slate-400 block text-[10px]">Identified Suspect Name:</span>
                  <span className="font-bold text-white text-sm">{match.name || 'Unknown Suspect'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Originally Flagged By:</span>
                  <span className="font-semibold text-slate-200">{match.flaggedBy || 'Crime Branch Officer'}</span>
                </div>
              </div>

              {/* Previous Cases Linkage Box */}
              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-700/60 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-200">
                  <div className="flex items-center space-x-1.5 text-blue-400">
                    <FolderKanban className="w-3.5 h-3.5" />
                    <span>Previous Case Linkages & Records:</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {match.previousCases?.length || 1} Linked Case(s)
                  </span>
                </div>

                {match.previousCases && match.previousCases.length > 0 ? (
                  match.previousCases.map((prevCase, cIdx) => (
                    <div key={cIdx} className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-rose-400 text-xs">
                          {prevCase.caseNumber} - {prevCase.caseName}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {prevCase.flaggedAt ? new Date(prevCase.flaggedAt).toLocaleDateString('en-IN') : 'Previous Case'}
                        </span>
                      </div>

                      {prevCase.notes && (
                        <p className="text-[11px] text-slate-300 italic">
                          "{prevCase.notes}"
                        </p>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-700/50">
                        <span>Lead IO: {prevCase.officerName || match.flaggedBy}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-2 rounded bg-slate-800/60 border border-slate-700/50 text-[11px] text-slate-300">
                    Flagged in previous investigation files.
                  </div>
                )}
              </div>

            </div>
          ))}
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end space-x-3 pt-4 mt-4 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors shadow-sm"
          >
            Acknowledge & Proceed
          </button>
        </div>

      </div>
    </div>
  );
}
