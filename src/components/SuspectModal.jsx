import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, AlertTriangle, Check, UserPlus } from 'lucide-react';
import { api } from '../utils/api';

export function SuspectModal({
  isOpen,
  onClose,
  targetNumber,
  currentCase,
  onSuspectSaved,
  existingSuspect = null
}) {
  const [name, setName] = useState('');
  const [alias, setAlias] = useState('');
  const [riskLevel, setRiskLevel] = useState('High');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (existingSuspect) {
      setName(existingSuspect.name || '');
      setAlias(existingSuspect.alias || '');
      setRiskLevel(existingSuspect.riskLevel || 'High');
      setNotes(existingSuspect.notes || '');
    } else {
      setName('');
      setAlias('');
      setRiskLevel('High');
      setNotes('');
    }
  }, [existingSuspect, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await api.addSuspect({
        phoneNumber: targetNumber,
        name: name.trim() || 'Identified Target',
        alias: alias.trim(),
        riskLevel,
        notes: notes.trim(),
        caseId: currentCase?.id,
        caseNumber: currentCase?.caseNumber,
        caseName: currentCase?.caseName
      });

      if (res.success) {
        onSuspectSaved(res.suspect);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Failed to mark suspect');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn text-slate-100">
      <div className="relative w-full max-w-lg cyber-card-danger rounded-2xl p-6 border border-red-500/60 shadow-glow-danger">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-red-500/30">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-red-950 text-red-400 border border-red-500/50 shadow-glow-danger">
              <ShieldAlert className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white tracking-wide flex items-center space-x-2">
                <span>Flag Target As Crime Suspect</span>
              </h2>
              <p className="text-xs text-red-400 font-mono">
                CENTRAL INTELLIGENCE WATCHLIST & CROSS-CASE LINKING
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-police-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/80 border border-red-500/60 text-red-300 text-xs flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Target Phone Number Pill */}
          <div className="p-3 rounded-xl bg-police-950/80 border border-police-700 flex items-center justify-between font-mono">
            <div>
              <span className="text-[11px] text-slate-400 uppercase block font-sans">Target Mobile Number:</span>
              <span className="text-sm font-bold text-police-cyan">+91 {targetNumber}</span>
            </div>
            {currentCase && (
              <div className="text-right">
                <span className="text-[11px] text-slate-400 uppercase block font-sans">Case File:</span>
                <span className="text-xs font-bold text-white">{currentCase.caseNumber}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Suspect Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Suspect Full Name / Identity
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar / Unknown"
                className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              />
            </div>

            {/* Alias */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Known Alias / Nickname
              </label>
              <input
                type="text"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="e.g. Rocky / The Mule"
                className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>

          </div>

          {/* Risk Level */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Threat / Risk Assessment Level
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { level: 'Critical', color: 'border-red-500 text-red-400 bg-red-950/60' },
                { level: 'High', color: 'border-orange-500 text-orange-400 bg-orange-950/60' },
                { level: 'Medium', color: 'border-amber-500 text-amber-400 bg-amber-950/60' },
                { level: 'Low', color: 'border-blue-500 text-blue-400 bg-blue-950/60' }
              ].map(({ level, color }) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setRiskLevel(level)}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                    riskLevel === level
                      ? `${color} shadow-lg ring-1 ring-white/30 scale-[1.02]`
                      : 'border-police-700 text-slate-400 bg-police-950 hover:bg-police-900'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Officer Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Investigative Observations & Case Link Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="e.g. Associated with fake bank accounts, observed near crime site during midnight hours..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-red-500"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-police-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-police-800 hover:bg-police-700 rounded-lg transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center space-x-2 px-5 py-2 text-xs font-bold uppercase tracking-wider bg-red-600 hover:bg-red-500 text-white rounded-lg transition-all shadow-glow-danger disabled:opacity-50"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{submitting ? 'Saving to Watchlist...' : 'Flag Suspect in Central DB'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
