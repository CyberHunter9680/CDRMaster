import React, { useState } from 'react';
import { X, FolderPlus, Shield, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function CaseModal({ isOpen, onClose, onCreateCase }) {
  const { user } = useAuth();
  const [caseNumber, setCaseNumber] = useState(`CR-2026/${Math.floor(1000 + Math.random() * 9000)}`);
  const [caseName, setCaseName] = useState('');
  const [officerName, setOfficerName] = useState(user?.name || '');
  const [category, setCategory] = useState('Cyber Crime');
  const [priority, setPriority] = useState('High');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!caseNumber.trim() || !caseName.trim()) {
      setError('Please provide both Case Number and Case Name.');
      return;
    }

    try {
      setSubmitting(true);
      await onCreateCase({
        caseNumber: caseNumber.trim(),
        caseName: caseName.trim(),
        officerName: officerName.trim() || user?.name,
        category,
        priority,
        incidentDate,
        description
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create case');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg cyber-card rounded-2xl border border-police-cyan/40 p-6 text-slate-100 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-police-700">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-police-cyan/10 border border-police-cyan/30 text-police-cyan">
              <FolderPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-wide">
                Register New Police Case
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                INITIALIZE INVESTIGATION FILE & CDR WORKSPACE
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

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/70 border border-red-500/50 text-red-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Case Number */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Case / FIR Number <span className="text-police-cyan">*</span>
              </label>
              <input
                type="text"
                value={caseNumber}
                onChange={(e) => setCaseNumber(e.target.value)}
                placeholder="e.g. CR-2026/0491"
                required
                className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan focus:ring-1 focus:ring-police-cyan font-mono"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Crime Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 focus:outline-none focus:border-police-cyan focus:ring-1 focus:ring-police-cyan"
              >
                <option value="Cyber Crime">Cyber Crime / Financial Fraud</option>
                <option value="Robbery">Robbery / Dacoity</option>
                <option value="Narcotics">Narcotics & Drugs Smuggling</option>
                <option value="Homicide">Homicide / Murder</option>
                <option value="Kidnapping">Kidnapping / Ransom</option>
                <option value="Extortion">Extortion & Threat Calls</option>
                <option value="Terrorism / Threat">Terrorism / High Threat</option>
                <option value="Surveillance">Special Surveillance</option>
              </select>
            </div>

          </div>

          {/* Case Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Case Title / Operation Name <span className="text-police-cyan">*</span>
            </label>
            <input
              type="text"
              value={caseName}
              onChange={(e) => setCaseName(e.target.value)}
              placeholder="e.g. Operation Hawk - Highway Cargo Theft Ring"
              required
              className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan focus:ring-1 focus:ring-police-cyan"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            {/* IO Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Investigating Officer
              </label>
              <input
                type="text"
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                placeholder="Officer Name"
                className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan"
              />
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Priority Level
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 focus:outline-none focus:border-police-cyan"
              >
                <option value="Critical">Critical Priority</option>
                <option value="High">High Priority</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            {/* Incident Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Incident Date
              </label>
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 focus:outline-none focus:border-police-cyan"
              />
            </div>

          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Case Summary / Initial Intelligence Notes
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Brief details regarding the incident, target suspect numbers, FIR station, etc..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-police-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-300 hover:text-white bg-police-800 hover:bg-police-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center space-x-2 px-5 py-2 text-xs font-bold uppercase tracking-wider bg-police-cyan text-police-950 hover:bg-cyan-300 rounded-lg transition-all shadow-glow-cyan disabled:opacity-50"
            >
              <FolderPlus className="w-4 h-4" />
              <span>{submitting ? 'Creating...' : 'Create Case File'}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
