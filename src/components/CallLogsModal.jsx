import React, { useState, useEffect } from 'react';
import { X, Search, PhoneCall, Clock, MapPin, Download, Filter, ChevronLeft, ChevronRight, FileSpreadsheet, Trash2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../utils/api';

export function CallLogsModal({ isOpen, onClose, caseId, records = [], targetNumber = null, onCDRCleared }) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [totalRecords, setTotalRecords] = useState(0);
  const [serverRecords, setServerRecords] = useState([]);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (caseId) {
      async function fetchLogs() {
        try {
          const offset = (page - 1) * limit;
          const res = await api.getRecords(caseId, {
            limit,
            offset,
            target: targetNumber,
            search,
            filterType
          });
          if (res.success) {
            setServerRecords(res.records || []);
            setTotalRecords(res.total || 0);
          }
        } catch (err) {
          console.error('Error fetching logs:', err);
        }
      }
      fetchLogs();
    } else {
      setServerRecords(records);
      setTotalRecords(records.length);
    }
  }, [isOpen, caseId, page, search, filterType, targetNumber, records]);

  if (!isOpen) return null;

  const totalPages = Math.ceil(totalRecords / limit) || 1;

  const exportToExcel = async () => {
    try {
      const res = await api.getRecords(caseId, {
        limit: 5000,
        offset: 0,
        target: targetNumber,
        search,
        filterType
      });
      const exportList = res.records || serverRecords;

      const ws = XLSX.utils.json_to_sheet(exportList.map((r, i) => ({
        "Sr No": i + 1,
        "Calling Number": r.caller,
        "Called Number": r.called,
        "Call Type": r.callType,
        "Date & Time": r.timestampFormatted || r.timestamp,
        "Duration (Sec)": r.duration,
        "Cell Tower ID": r.cellId,
        "Location Name": r.locationName,
        "Latitude": r.lat,
        "Longitude": r.lng,
        "IMEI": r.imei || ''
      })));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "CDR_Logs");
      XLSX.writeFile(wb, `CDR_Logs_${targetNumber || 'Case'}_${Date.now()}.xlsx`);
    } catch (err) {
      alert('Export failed: ' + err.message);
    }
  };

  const handleClearCDR = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to clear all Call Detail Records (CDR) for this case?\n\n' +
      '• ALL call logs and tower movement points will be deleted.\n' +
      '• The Case File, Case Number, IO, and Case Status will NOT be deleted and remain completely safe.'
    );

    if (!confirmed) return;

    try {
      setClearing(true);
      await api.clearCaseCDR(caseId);
      alert('All CDR records have been cleared successfully. Case file is preserved.');
      if (onCDRCleared) {
        onCDRCleared();
      }
      onClose();
    } catch (err) {
      alert(err.message || 'Failed to clear CDR data');
    } finally {
      setClearing(false);
    }
  };

  const renderPhoneNumber = (num) => {
    if (!num || num === 'UNKNOWN_PARTY') {
      return (
        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-400 border border-slate-700">
          UNKNOWN
        </span>
      );
    }
    const clean = String(num).replace(/^\+91/, '').trim();
    return <span className="font-mono font-bold text-white">+91 {clean}</span>;
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn text-slate-100">
      <div className="relative w-full max-w-6xl cyber-card rounded-2xl p-5 sm:p-6 border border-police-cyan/40 shadow-2xl flex flex-col max-h-[92vh] bg-police-950">
        
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between pb-3.5 mb-4 border-b border-police-700/80 gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-police-cyan/10 text-police-cyan border border-police-cyan/30 shadow-glow-cyan">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap">
                <h2 className="text-base font-extrabold text-white tracking-wide">
                  Detailed Call Detail Records (CDR)
                </h2>
                {targetNumber && (
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-police-cyan/10 text-police-cyan border border-police-cyan/40">
                    Target: +91 {targetNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {totalRecords.toLocaleString()} TOTAL INDEXED ROWS • ACCELERATED HIGH-SPEED VIEW
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            {/* Clear CDR Records Button */}
            {totalRecords > 0 && (
              <button
                onClick={handleClearCDR}
                disabled={clearing}
                className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-red-950/80 hover:bg-red-900 text-red-400 hover:text-red-300 border border-red-500/40 transition-all shadow-md disabled:opacity-50"
                title="Delete only CDR call data (Case file will remain safe)"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                <span>{clearing ? 'Clearing...' : 'Clear Call Data Records'}</span>
              </button>
            )}

            <button
              onClick={exportToExcel}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-police-800 text-slate-200 hover:text-white hover:bg-police-700 border border-police-600 transition-all shadow-md"
            >
              <Download className="w-3.5 h-3.5 text-police-cyan" />
              <span>Export Excel</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-police-800 border border-police-700 transition-colors"
              title="Close Modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          
          {/* Search Input */}
          <div className="relative flex-1 min-w-[260px]">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by caller, called, cell tower, location..."
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-police-900 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan font-mono transition-all"
            />
            {search && (
              <button
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>

          {/* Type Filter Buttons */}
          <div className="flex items-center p-1 rounded-xl bg-police-900 border border-police-700 text-xs">
            {['ALL', 'INCOMING', 'OUTGOING', 'SMS'].map((type) => (
              <button
                key={type}
                onClick={() => {
                  setFilterType(type);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  filterType === type
                    ? 'bg-police-cyan text-police-950 shadow-glow-cyan'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

        </div>

        {/* Call Records Table Container */}
        <div className="flex-1 overflow-x-auto overflow-y-auto border border-police-800 rounded-xl bg-police-950/80 custom-scrollbar relative min-h-[320px]">
          <table className="w-full text-left text-xs border-collapse min-w-[950px]">
            <thead className="sticky top-0 bg-police-900 border-b border-police-700 text-[11px] font-mono uppercase text-slate-400 z-10 select-none">
              <tr>
                <th className="py-3 px-3.5 w-12 text-center">#</th>
                <th className="py-3 px-3.5 w-40">Calling (A-Party)</th>
                <th className="py-3 px-3.5 w-40">Called (B-Party)</th>
                <th className="py-3 px-3.5 w-32 text-center">Call Type</th>
                <th className="py-3 px-3.5 w-48">Timestamp</th>
                <th className="py-3 px-3.5 w-24 text-center">Duration</th>
                <th className="py-3 px-3.5 min-w-[200px]">Tower ID & Location</th>
                <th className="py-3 px-3.5 w-36 text-right">Coordinates</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-police-800/60 font-mono">
              {serverRecords.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-slate-500 font-sans text-xs">
                    No CDR records found.
                  </td>
                </tr>
              ) : (
                serverRecords.map((r, i) => (
                  <tr key={r.id || i} className="hover:bg-police-900/60 transition-colors">
                    <td className="py-2.5 px-3.5 text-center text-slate-500 text-[11px]">
                      {(page - 1) * limit + i + 1}
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      {renderPhoneNumber(r.caller)}
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      {renderPhoneNumber(r.called)}
                    </td>
                    <td className="py-2.5 px-3.5 text-center whitespace-nowrap font-sans">
                      <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        (r.callType || '').includes('Incoming')
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                          : (r.callType || '').includes('SMS')
                          ? 'bg-purple-950 text-purple-300 border border-purple-500/40'
                          : 'bg-blue-950 text-blue-300 border border-blue-500/40'
                      }`}>
                        {r.callType}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap text-police-cyan text-[11px] font-medium">
                      {r.timestampFormatted || r.timestamp}
                    </td>
                    <td className="py-2.5 px-3.5 text-center whitespace-nowrap text-slate-200">
                      {r.duration > 0 ? `${r.duration}s` : '0s'}
                    </td>
                    <td className="py-2.5 px-3.5 max-w-[240px]">
                      <div className="truncate">
                        <span className="font-bold text-slate-100">{r.cellId || 'N/A'}</span>
                        {r.locationName && (
                          <span className="text-[11px] text-slate-400 block truncate" title={r.locationName}>
                            {r.locationName}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap text-slate-400 text-[11px]">
                      {typeof r.lat === 'number' ? r.lat.toFixed(4) : r.lat}, {typeof r.lng === 'number' ? r.lng.toFixed(4) : r.lng}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer with Pagination Controls */}
        <div className="flex flex-wrap items-center justify-between pt-3.5 mt-3 border-t border-police-700/80 gap-3">
          <div className="flex items-center space-x-2 text-xs font-mono">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-police-900 border border-police-700 hover:bg-police-800 disabled:opacity-30 disabled:hover:bg-police-900 transition-all text-slate-200"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <span className="text-slate-400 px-2">
              Page <strong className="text-police-cyan font-bold">{page}</strong> of <strong className="text-white">{totalPages}</strong>
            </span>

            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-police-900 border border-police-700 hover:bg-police-800 disabled:opacity-30 disabled:hover:bg-police-900 transition-all text-slate-200"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold bg-police-800 hover:bg-police-700 text-slate-200 hover:text-white rounded-xl border border-police-600 transition-all shadow-md"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
