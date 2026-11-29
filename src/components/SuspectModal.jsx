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
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn text-slate-100">
      <div className="relative w-full max-w-lg bg-slate-900 rounded-xl p-6 border border-slate-800 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white tracking-normal flex items-center space-x-2">
                <span>Flag Target As Crime Suspect</span>
              </h2>
              <p className="text-xs text-slate-400">
                Central intelligence watchlist and cross-case linkage
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Target Phone Number Pill */}
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block">Target Mobile Number:</span>
              <span className="text-sm font-semibold text-blue-400">+91 {targetNumber}</span>
            </div>
            {currentCase && (
              <div className="text-right">
                <span className="text-[11px] text-slate-400 block">Case File:</span>
                <span className="text-xs font-semibold text-white">{currentCase.caseNumber}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Suspect Name */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Suspect Full Name / Identity
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar / Unknown"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-750 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Alias */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Known Alias / Nickname
              </label>
              <input
                type="text"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="e.g. Rocky"
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-750 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

          </div>

          {/* Risk Level */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Threat / Risk Assessment Level
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { level: 'Critical', color: 'border-rose-500 text-rose-300 bg-rose-500/15' },
                { level: 'High', color: 'border-amber-500 text-amber-300 bg-amber-500/15' },
                { level: 'Medium', color: 'border-blue-500 text-blue-300 bg-blue-500/15' },
                { level: 'Low', color: 'border-slate-500 text-slate-300 bg-slate-500/15' }
              ].map(({ level, color }) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setRiskLevel(level)}
                  className={`py-1.5 px-3 rounded-lg text-xs font-medium border transition-colors ${
                    riskLevel === level
                      ? `${color} font-semibold shadow-sm`
                      : 'border-slate-750 text-slate-400 bg-slate-950 hover:bg-slate-800'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Officer Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Observations & Case Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="e.g. Associated with financial mule accounts, observed near incident tower..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-750 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-lg transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center space-x-1.5 px-4 py-2 text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors shadow-sm disabled:opacity-50"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{submitting ? 'Saving...' : 'Add to Watchlist'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
