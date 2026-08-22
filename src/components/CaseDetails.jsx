import React, { useState, useEffect, useCallback } from 'react';
import {
  FolderKanban,
  UploadCloud,
  FileSpreadsheet,
  MapPin,
  ListFilter,
  BarChart3,
  Calendar,
  User,
  Shield,
  Radio,
  ArrowLeft,
  Download,
  Clock,
  Layers,
  AlertCircle,
  Zap
} from 'lucide-react';
import { NumberList } from './NumberList';
import { CDRMap } from './CDRMap';
import { CDRUploader } from './CDRUploader';
import { SuspectModal } from './SuspectModal';
import { CallLogsModal } from './CallLogsModal';
import { MatchAlertModal } from './MatchAlertModal';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export function CaseDetails({
  caseId,
  onBack,
  suspects = [],
  onRefreshSuspects
}) {
  const { isAdmin } = useAuth();
  const [caseData, setCaseData] = useState(null);
  
  // High-Scale Big Data State
  const [numbers, setNumbers] = useState([]);
  const [totalNumbersCount, setTotalNumbersCount] = useState(0);
  const [numberPage, setNumberPage] = useState(1);
  const [numberSearch, setNumberSearch] = useState('');
  const [selectedNumbers, setSelectedNumbers] = useState([]);
  const [trajectoryRecords, setTrajectoryRecords] = useState([]);
  const [focusedNumber, setFocusedNumber] = useState(null);
  const [loading, setLoading] = useState(true);
  const [numbersLoading, setNumbersLoading] = useState(false);
  const hasAutoSelectedRef = React.useRef(false);

  // View state
  const [activeTab, setActiveTab] = useState('split');

  // Modals state
  const [isSuspectModalOpen, setIsSuspectModalOpen] = useState(false);
  const [suspectTargetNumber, setSuspectTargetNumber] = useState(null);
  const [isCallLogsModalOpen, setIsCallLogsModalOpen] = useState(false);
  const [callLogsTargetNumber, setCallLogsTargetNumber] = useState(null);

  // Cross-Case Suspect Match Alert state
  const [matchAlerts, setMatchAlerts] = useState([]);
  const [isMatchAlertOpen, setIsMatchAlertOpen] = useState(false);

  // 1. Fetch Case Info
  const fetchCaseDetails = useCallback(async () => {
    try {
      const res = await api.getCaseById(caseId);
      if (res.success) {
        setCaseData(res.case);
      }
    } catch (err) {
      console.error('Error loading case:', err);
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  // 2. Fetch Aggregated Target Numbers (Paginated & Fast Indexed)
  const fetchNumbers = useCallback(async () => {
    try {
      setNumbersLoading(true);
      const pageSize = 100;
      const offset = (numberPage - 1) * pageSize;
      const res = await api.getCaseNumbers(caseId, {
        limit: pageSize,
        offset,
        search: numberSearch
      });
      if (res.success) {
        const nums = res.numbers || [];
        setNumbers(nums);
        setTotalNumbersCount(res.totalCount || 0);

        // Auto-select top 5 numbers once
        if (!hasAutoSelectedRef.current && nums.length > 0) {
          hasAutoSelectedRef.current = true;
          setSelectedNumbers(nums.slice(0, 5).map(n => n.phoneNumber));
        }
      }
    } catch (err) {
      console.error('Error loading target numbers:', err);
    } finally {
      setNumbersLoading(false);
    }
  }, [caseId, numberPage, numberSearch]);

  const selectedNumbersKey = selectedNumbers.join(',');

  // 3. Fetch Chronological Trajectory Points for Selected Target Numbers
  const fetchTrajectory = useCallback(async () => {
    if (!caseId || selectedNumbers.length === 0) {
      setTrajectoryRecords([]);
      return;
    }

    try {
      const res = await api.getTrajectory(caseId, selectedNumbers);
      if (res.success) {
        setTrajectoryRecords(res.records || []);
      }
    } catch (err) {
      console.error('Error loading trajectory:', err);
    }
  }, [caseId, selectedNumbersKey]);

  useEffect(() => {
    if (caseId) {
      hasAutoSelectedRef.current = false;
      fetchCaseDetails();
    }
  }, [caseId, fetchCaseDetails]);

  useEffect(() => {
    if (caseId) {
      fetchNumbers();
    }
  }, [caseId, numberPage, numberSearch, fetchNumbers]);

  useEffect(() => {
    let isCancelled = false;
    async function loadTrajectory() {
      if (!caseId || selectedNumbers.length === 0) {
        setTrajectoryRecords([]);
        return;
      }
      try {
        const res = await api.getTrajectory(caseId, selectedNumbers);
        if (res.success && !isCancelled) {
          setTrajectoryRecords(res.records || []);
        }
      } catch (err) {
        console.error('Error loading trajectory:', err);
      }
    }
    loadTrajectory();
    return () => { isCancelled = true; };
  }, [caseId, selectedNumbersKey]);

  // Handle number toggle checkbox on left panel
  const handleToggleNumber = (phone) => {
    setSelectedNumbers((prev) =>
      prev.includes(phone) ? prev.filter((p) => p !== phone) : [...prev, phone]
    );
  };

  const handleSelectAll = () => {
    const pagePhones = numbers.map((n) => n.phoneNumber);
    setSelectedNumbers(Array.from(new Set([...selectedNumbers, ...pagePhones])));
  };

  const handleSelectTop = (count = 10) => {
    const topPhones = numbers.slice(0, count).map((n) => n.phoneNumber);
    setSelectedNumbers(topPhones);
  };

  const handleDeselectAll = () => {
    setSelectedNumbers([]);
  };

  // 3-dots action handlers
  const handleMarkSuspect = (phone) => {
    setSuspectTargetNumber(phone);
    setIsSuspectModalOpen(true);
  };

  const handleViewCallLogs = (phone) => {
    setCallLogsTargetNumber(phone);
    setIsCallLogsModalOpen(true);
  };

  const handleFocusNumberOnMap = (phone) => {
    if (!selectedNumbers.includes(phone)) {
      setSelectedNumbers((prev) => [...prev, phone]);
    }
    setFocusedNumber(phone);
  };

  const handleUploadSuccess = () => {
    fetchCaseDetails();
    fetchNumbers();
    setActiveTab('split');
  };

  const handleMatchAlertTrigger = (matches) => {
    if (matches && matches.length > 0) {
      setMatchAlerts(matches);
      setIsMatchAlertOpen(true);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await api.updateCase(caseId, { status: newStatus });
      setCaseData((prev) => ({ ...prev, status: newStatus }));
    } catch (err) {
      alert(err.message || 'Failed to update case status');
    }
  };

  const handleClearCDRData = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to clear all Call Detail Records (CDR) for Case ${caseData.caseNumber}?\n\n` +
      '• ALL call logs and tower movement points will be deleted.\n' +
      '• The Case File, Case Number, IO, and Case Status will NOT be deleted and remain completely safe.'
    );

    if (!confirmed) return;

    try {
      await api.clearCaseCDR(caseId);
      alert('All CDR records have been cleared successfully. Case file is preserved.');
      fetchCaseDetails();
      fetchNumbers();
      fetchTrajectory();
    } catch (err) {
      alert(err.message || 'Failed to clear CDR data');
    }
  };

  if (loading || !caseData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-400">
        <div className="w-8 h-8 rounded-full border-2 border-police-cyan border-t-transparent animate-spin mb-3"></div>
        <p className="text-sm font-mono text-police-cyan">Decrypting & Loading High-Scale Case File...</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1750px] mx-auto px-3 sm:px-5 lg:px-6 py-4 space-y-4 text-slate-100 flex flex-col h-[calc(100vh-80px)]">
      
      {/* CASE HEADER BAR */}
      <div className="cyber-card rounded-2xl p-4 border border-police-700/80 shadow-xl flex flex-wrap items-center justify-between gap-3">
        
        {/* Left: Back button & Case Info */}
        <div className="flex items-center space-x-3.5">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-police-800 hover:bg-police-700 text-slate-300 hover:text-white border border-police-600 transition-colors"
            title="Back to All Cases"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div>
            <div className="flex items-center space-x-2">
              <span className="font-mono text-sm font-black text-police-cyan">
                {caseData.caseNumber}
              </span>
              <span className="text-slate-500">•</span>
              <h1 className="text-base font-extrabold text-white tracking-wide">
                {caseData.caseName}
              </h1>

              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                caseData.priority === 'Critical'
                  ? 'bg-red-950 text-red-400 border border-red-500/50'
                  : caseData.priority === 'High'
                  ? 'bg-orange-950 text-orange-400 border border-orange-500/50'
                  : 'bg-blue-950 text-blue-400 border border-blue-500/50'
              }`}>
                {caseData.priority} Priority
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono mt-1">
              <span className="flex items-center space-x-1">
                <User className="w-3 h-3 text-slate-400" />
                <span>IO: {caseData.officerName || 'Lead Officer'}</span>
              </span>
              <span>•</span>
              <span className="flex items-center space-x-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span>Date: {caseData.incidentDate || 'N/A'}</span>
              </span>
              <span>•</span>
              <span className="text-slate-300">
                Category: <strong className="text-white">{caseData.category}</strong>
              </span>
              <span>•</span>
              <span className="text-police-cyan font-bold">
                {(caseData.totalRecords || 0).toLocaleString()} CDR Records
              </span>
              <span>•</span>
              <span className="text-emerald-400 font-bold">
                {(caseData.uniqueNumbersCount || totalNumbersCount).toLocaleString()} Targets
              </span>
            </div>
          </div>
        </div>

        {/* Right: Status Selector & Action Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Status Dropdown */}
          <select
            value={caseData.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="px-3 py-1.5 text-xs font-bold rounded-xl bg-police-950 border border-police-700 text-slate-100 focus:outline-none focus:border-police-cyan font-mono"
          >
            <option value="Under Investigation">⏳ Under Investigation</option>
            <option value="Suspect Identified">🚨 Suspect Identified</option>
            <option value="Solved">✅ Solved</option>
            <option value="Closed">📁 Closed File</option>
          </select>

          {/* View Toggle Tabs */}
          <div className="flex items-center rounded-xl bg-police-950 p-1 border border-police-700 text-xs">
            <button
              onClick={() => setActiveTab('split')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                activeTab === 'split'
                  ? 'bg-police-cyan text-police-950 shadow-glow-cyan'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Split Map View</span>
            </button>

            {!isAdmin && (
              <button
                onClick={() => setActiveTab('uploader')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                  activeTab === 'uploader'
                    ? 'bg-police-cyan text-police-950 shadow-glow-cyan'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload CDR</span>
              </button>
            )}

            <button
              onClick={() => {
                setCallLogsTargetNumber(null);
                setIsCallLogsModalOpen(true);
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-slate-300 hover:text-white font-semibold transition-all"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>All Logs ({(caseData.totalRecords || 0).toLocaleString()})</span>
            </button>

            {!isAdmin && caseData.totalRecords > 0 && (
              <button
                onClick={handleClearCDRData}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-red-950/80 hover:bg-red-900 text-red-400 hover:text-red-300 border border-red-500/40 text-xs font-bold transition-all"
                title="Delete only CDR call logs (Case file will remain safe)"
              >
                <span>Clear CDR</span>
              </button>
            )}
          </div>

        </div>

      </div>

      {/* WORKSPACE CONTENT AREA */}
      {activeTab === 'uploader' ? (
        <div className="max-w-3xl mx-auto w-full pt-4">
          <CDRUploader
            caseId={caseId}
            onUploadSuccess={handleUploadSuccess}
            onMatchAlert={handleMatchAlertTrigger}
          />
        </div>
      ) : (
        /* MAIN SPLIT-SCREEN LAYOUT: LEFT = NUMBER LIST, RIGHT = INTERACTIVE MAP */
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3.5 min-h-0 overflow-hidden">
          
          {/* LEFT SIDE PANEL: TARGET NUMBERS LIST */}
          <div className="lg:col-span-4 h-full overflow-hidden flex flex-col">
            <NumberList
              numbers={numbers}
              totalNumbersCount={totalNumbersCount}
              selectedNumbers={selectedNumbers}
              onToggleNumber={handleToggleNumber}
              onSelectAll={handleSelectAll}
              onDeselectAll={handleDeselectAll}
              onSelectTop={handleSelectTop}
              onMarkSuspect={handleMarkSuspect}
              onViewCallLogs={handleViewCallLogs}
              onFocusNumberOnMap={handleFocusNumberOnMap}
              suspects={suspects}
              searchQuery={numberSearch}
              onSearchChange={(q) => {
                setNumberSearch(q);
                setNumberPage(1);
              }}
              currentPage={numberPage}
              pageSize={100}
              onPageChange={setNumberPage}
              loading={numbersLoading}
            />
          </div>

          {/* RIGHT SIDE PANEL: INTERACTIVE CANVAS MAP & TRAJECTORY */}
          <div className="lg:col-span-8 h-full min-h-[450px] relative overflow-hidden rounded-xl">
            <CDRMap
              records={trajectoryRecords}
              numbers={numbers}
              selectedNumbers={selectedNumbers}
              focusedNumber={focusedNumber}
              suspects={suspects}
            />
          </div>

        </div>
      )}

      {/* SUSPECT TAGGING MODAL */}
      <SuspectModal
        isOpen={isSuspectModalOpen}
        onClose={() => setIsSuspectModalOpen(false)}
        targetNumber={suspectTargetNumber}
        currentCase={caseData}
        onSuspectSaved={() => {
          onRefreshSuspects();
          fetchCaseDetails();
          fetchNumbers();
        }}
        existingSuspect={suspects.find(
          (s) =>
            s.phoneNumber.replace(/[^0-9]/g, '').slice(-10) ===
            (suspectTargetNumber || '').replace(/[^0-9]/g, '').slice(-10)
        )}
      />

      {/* FAST PAGINATED CALL LOGS MODAL */}
      <CallLogsModal
        isOpen={isCallLogsModalOpen}
        onClose={() => setIsCallLogsModalOpen(false)}
        caseId={caseId}
        targetNumber={callLogsTargetNumber}
        onCDRCleared={() => {
          fetchCaseDetails();
          fetchNumbers();
          fetchTrajectory();
        }}
      />

      {/* CROSS-CASE SUSPECT MATCH ALERT MODAL */}
      <MatchAlertModal
        isOpen={isMatchAlertOpen}
        onClose={() => setIsMatchAlertOpen(false)}
        matches={matchAlerts}
      />

    </div>
  );
}
