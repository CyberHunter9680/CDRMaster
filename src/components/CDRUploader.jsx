import React, { useState, useRef } from 'react';
import { UploadCloud, FileSpreadsheet, Download, Radio, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '../utils/api';

export function CDRUploader({ caseId, onUploadSuccess, onMatchAlert }) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileInputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;

    // Check extension
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv', 'txt'].includes(ext)) {
      setError('Please upload a valid Excel (.xlsx, .xls) or CSV (.csv) CDR file.');
      return;
    }

    setError('');
    setSuccessMsg('');
    setUploading(true);

    try {
      const res = await api.uploadCDR(caseId, file);
      if (res.success) {
        setSuccessMsg(`Successfully processed ${res.recordsCount} records! Found ${res.uniqueNumbersCount} unique mobile targets.`);
        onUploadSuccess(res);

        // Check if Cross-Case Suspect Matches were detected!
        if (res.suspectMatches && res.suspectMatches.length > 0) {
          onMatchAlert(res.suspectMatches);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to upload and parse CDR file');
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleDownloadSampleTemplate = () => {
    window.open('/api/sample-cdr-download', '_blank');
  };

  return (
    <div className="cyber-card rounded-xl p-5 border border-police-700 shadow-xl text-slate-100">
      
      {/* Title Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-police-700/80">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-police-cyan/10 text-police-cyan border border-police-cyan/30">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">
              Upload Call Detail Records (CDR)
            </h3>
            <p className="text-[11px] text-slate-400 font-mono">
              PARSES CALLER, RECEIVER, CELL TOWER, LAT/LNG & TIME TRAJECTORY
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleDownloadSampleTemplate}
            type="button"
            className="flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-police-800 text-slate-300 hover:text-white hover:bg-police-700 border border-police-600/60 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Format (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
          isDragging
            ? 'border-police-cyan bg-police-cyan/10 shadow-glow-cyan'
            : 'border-police-700/80 bg-police-950/40 hover:border-police-cyan/60 hover:bg-police-900/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv,.txt"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="hidden"
        />

        {uploading ? (
          <div className="flex flex-col items-center space-y-2 py-4">
            <Loader2 className="w-9 h-9 text-police-cyan animate-spin" />
            <p className="text-sm font-semibold text-police-cyan">
              Processing & Analysing CDR Rows...
            </p>
            <p className="text-xs text-slate-400 font-mono">
              Extracting mobile targets, resolving towers, checking cross-case suspects...
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center space-y-2 py-2">
            <div className="p-3 rounded-full bg-police-800/80 text-police-cyan border border-police-cyan/20">
              <FileSpreadsheet className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-200">
                Drag & Drop CDR File Here, or <span className="text-police-cyan underline">Browse</span>
              </p>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Supported: Excel (.xlsx, .xls), CSV (.csv), Text (.txt)
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Status Messages */}
      {error && (
        <div className="mt-3 p-3 rounded-lg bg-red-950/70 border border-red-500/50 text-red-300 text-xs flex items-center space-x-2 animate-fadeIn">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mt-3 p-3 rounded-lg bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-xs flex items-center space-x-2 animate-fadeIn">
          <CheckCircle className="w-4 h-4 flex-shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

    </div>
  );
}
