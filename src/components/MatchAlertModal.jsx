import React from 'react';
import { ShieldAlert, AlertTriangle, X, ArrowRight, FolderKanban, User, Calendar, ExternalLink } from 'lucide-react';

export function MatchAlertModal({ isOpen, onClose, matches = [], onInspectCase }) {
  if (!isOpen || !matches || matches.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fadeIn text-slate-100">
      <div className="relative w-full max-w-2xl cyber-card-danger rounded-2xl p-6 border-2 border-red-500 shadow-glow-danger">
        
        {/* Animated Alarm Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-red-500/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-2xl bg-red-950 text-red-400 border border-red-500 shadow-glow-danger animate-bounce">
              <ShieldAlert className="w-8 h-8 text-red-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 text-[10px] font-mono font-extrabold uppercase bg-red-600 text-white rounded">
                  PRIORITY INTELLIGENCE ALERT
                </span>
                <span className="text-xs font-mono text-red-300">
                  {matches.length} MATCH{matches.length > 1 ? 'ES' : ''} DETECTED
                </span>
              </div>
              <h2 className="text-lg font-black text-white tracking-wide mt-1">
                Cross-Case Suspect Match Detected!
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-police-800 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Subtitle Banner */}
        <div className="p-3 rounded-xl bg-red-950/90 border border-red-500/60 mb-5 text-xs text-red-200 leading-relaxed flex items-start space-x-2.5">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-white">
              The newly uploaded CDR records contain phone numbers already flagged in previous police cases!
            </p>
            <p className="text-[11px] text-red-300 mt-0.5">
              Review previous case linkages, syndicate associates, and modus operandi below.
            </p>
          </div>
        </div>

        {/* List of Matched Suspects */}
        <div className="max-h-96 overflow-y-auto space-y-4 pr-1">
          {matches.map((match, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-police-950/90 border border-red-500/50 shadow-lg text-xs space-y-3"
            >
              {/* Target Phone Number & Risk Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-police-800">
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-base font-extrabold text-police-cyan">
                    +91 {match.phoneNumber}
                  </span>
                  {match.alias && (
                    <span className="px-2 py-0.5 text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded">
                      Alias: "{match.alias}"
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-mono text-slate-400">Threat Level:</span>
                  <span className={`px-2 py-0.5 rounded font-extrabold uppercase text-[10px] ${
                    match.riskLevel === 'Critical'
                      ? 'bg-red-600 text-white'
                      : 'bg-orange-600 text-white'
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
              <div className="p-3 rounded-lg bg-police-900/80 border border-police-700/80 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-200">
                  <div className="flex items-center space-x-1.5 text-police-cyan">
                    <FolderKanban className="w-3.5 h-3.5" />
                    <span>Previous Case Linkages & Records:</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {match.previousCases?.length || 1} Linked Case(s)
                  </span>
                </div>

                {match.previousCases && match.previousCases.length > 0 ? (
                  match.previousCases.map((prevCase, cIdx) => (
                    <div key={cIdx} className="p-2.5 rounded bg-police-950/70 border border-police-800 space-y-1.5">
                      <div className="flex items-center justify-between font-mono">
                        <span className="font-bold text-red-400 text-xs">
                          {prevCase.caseNumber} - {prevCase.caseName}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {prevCase.flaggedAt ? new Date(prevCase.flaggedAt).toLocaleDateString('en-IN') : 'Previous Case'}
                        </span>
                      </div>

                      {prevCase.notes && (
                        <p className="text-[11px] text-slate-300 italic">
                          " {prevCase.notes} "
                        </p>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-police-800">
                        <span>Lead IO: {prevCase.officerName || match.flaggedBy}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-2 rounded bg-police-950/70 border border-police-800 text-[11px] text-slate-300">
                    Flagged in previous investigation files.
                  </div>
                )}
              </div>

            </div>
          ))}
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end space-x-3 pt-4 mt-4 border-t border-police-700">
          <button
            onClick={onClose}
            className="px-6 py-2 text-xs font-bold uppercase tracking-wider bg-red-600 hover:bg-red-500 text-white rounded-xl transition-all shadow-glow-danger"
          >
            Acknowledge & Proceed with Analysis
          </button>
        </div>

      </div>
    </div>
  );
}
