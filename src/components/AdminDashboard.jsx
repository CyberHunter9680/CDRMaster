import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import {
  Shield,
  FolderKanban,
  Users,
  CheckCircle,
  Clock,
  AlertTriangle,
  Radio,
  FileSpreadsheet,
  Activity,
  UserCheck,
  Building,
  RefreshCw
} from 'lucide-react';
import { api } from '../utils/api';

// Register ChartJS plugins
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

export function AdminDashboard({ onSelectCase }) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setRefreshing(true);
      const [statsRes, usersRes, logsRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers(),
        api.getAdminAuditLogs()
      ]);

      if (statsRes.success) setStats(statsRes.stats);
      if (usersRes.success) setUsers(usersRes.users);
      if (logsRes.success) setAuditLogs(logsRes.logs);
    } catch (err) {
      console.error('Error fetching admin dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-400">
        <Activity className="w-8 h-8 text-police-cyan animate-spin mb-2" />
        <p className="text-sm font-mono">Loading Real-Time Intelligence Statistics...</p>
      </div>
    );
  }

  // 1. Case Status Donut Chart Data
  const caseStatusData = {
    labels: ['Under Investigation (Pending)', 'Suspect Identified', 'Solved / Closed'],
    datasets: [
      {
        data: [
          stats.activeCases || 0,
          stats.suspectIdentifiedCases || 0,
          stats.closedCases || 0
        ],
        backgroundColor: ['#F59E0B', '#EF4444', '#10B981'],
        borderColor: '#0B132B',
        borderWidth: 2
      }
    ]
  };

  // 2. Hourly Call Activity Bar Chart Data (00:00 to 23:00)
  const hourlyLabels = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`);
  const hourlyActivityData = {
    labels: hourlyLabels,
    datasets: [
      {
        label: 'Calls & Location Pings Count',
        data: stats.hourlyDistribution || new Array(24).fill(0),
        backgroundColor: 'rgba(0, 240, 255, 0.65)',
        borderColor: '#00F0FF',
        borderWidth: 1,
        borderRadius: 4
      }
    ]
  };

  // 3. Crime Category Breakdown
  const catKeys = Object.keys(stats.categoriesBreakdown || {});
  const catValues = Object.values(stats.categoriesBreakdown || {});
  const categoryData = {
    labels: catKeys.length > 0 ? catKeys : ['General'],
    datasets: [
      {
        label: 'Cases Count',
        data: catValues.length > 0 ? catValues : [stats.totalCases],
        backgroundColor: [
          '#3B82F6',
          '#10B981',
          '#EF4444',
          '#F59E0B',
          '#8B5CF6',
          '#EC4899',
          '#06B6D4'
        ]
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#94A3B8',
          font: { family: 'Inter', size: 11 }
        }
      }
    },
    scales: {
      x: {
        ticks: { color: '#64748B', font: { size: 10, family: 'JetBrains Mono' } },
        grid: { color: 'rgba(42, 59, 102, 0.3)' }
      },
      y: {
        ticks: { color: '#64748B', font: { size: 10, family: 'JetBrains Mono' } },
        grid: { color: 'rgba(42, 59, 102, 0.3)' }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#94A3B8',
          font: { family: 'Inter', size: 11 }
        }
      }
    }
  };

  return (
    <div className="max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-fadeIn text-slate-100">
      
      {/* Admin Title Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-police-800">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-2xl bg-purple-950/80 text-purple-400 border border-purple-500/40 shadow-lg">
            <Shield className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-extrabold text-white tracking-wide">
                Admin Intelligence & Command Control Center
              </h1>
              <span className="px-2 py-0.5 text-xs font-mono font-bold bg-purple-900/60 text-purple-300 border border-purple-600/40 rounded">
                MASTER AUDIT
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              REAL-TIME CRIME CASE METRICS, SUSPECT LINKAGES & OFFICER AUDITS
            </p>
          </div>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={refreshing}
          className="flex items-center space-x-2 px-3.5 py-2 text-xs font-bold rounded-xl bg-police-800 hover:bg-police-700 text-slate-200 border border-police-600 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-police-cyan' : ''}`} />
          <span>Refresh Analytics</span>
        </button>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        
        {/* Total Cases */}
        <div className="cyber-card p-4 rounded-2xl border border-police-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Cases</span>
            <FolderKanban className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white">{stats.totalCases}</div>
          <p className="text-[10px] text-slate-400 font-mono mt-1">All Crime Files</p>
        </div>

        {/* Suspects Identified */}
        <div className="cyber-card p-4 rounded-2xl border border-red-500/50 shadow-glow-danger bg-red-950/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-red-400">Suspects Found</span>
            <Users className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-black text-red-400">{stats.totalSuspects}</div>
          <p className="text-[10px] text-red-300 font-mono mt-1">
            in {stats.suspectIdentifiedCases} Active Cases
          </p>
        </div>

        {/* Pending Investigation */}
        <div className="cyber-card p-4 rounded-2xl border border-amber-500/40 bg-amber-950/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Under Investigation</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-300">{stats.activeCases}</div>
          <p className="text-[10px] text-amber-400/80 font-mono mt-1">Pending Resolution</p>
        </div>

        {/* Solved Cases */}
        <div className="cyber-card p-4 rounded-2xl border border-emerald-500/40 bg-emerald-950/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Solved / Closed</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-300">{stats.closedCases}</div>
          <p className="text-[10px] text-emerald-400/80 font-mono mt-1">Investigation Complete</p>
        </div>

        {/* Cross Case Matches */}
        <div className="cyber-card p-4 rounded-2xl border border-purple-500/40 bg-purple-950/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300">Cross-Case Links</span>
            <AlertTriangle className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-purple-300">{stats.multiCaseSuspectsCount}</div>
          <p className="text-[10px] text-purple-400/80 font-mono mt-1">Syndicate Interlinks</p>
        </div>

        {/* Total CDR Rows */}
        <div className="cyber-card p-4 rounded-2xl border border-police-cyan/40 bg-cyan-950/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-police-cyan">CDR Records</span>
            <FileSpreadsheet className="w-4 h-4 text-police-cyan" />
          </div>
          <div className="text-2xl font-black text-police-cyan">{stats.totalCDRRecords}</div>
          <p className="text-[10px] text-cyan-300 font-mono mt-1">Tower Hits Processed</p>
        </div>

      </div>

      {/* CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Case Status Donut Chart */}
        <div className="cyber-card rounded-2xl p-5 border border-police-700 flex flex-col">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
            <span>Case Resolution Status</span>
            <span className="text-[10px] text-slate-400 font-mono">REAL-TIME</span>
          </h3>
          <div className="relative flex-1 min-h-[220px]">
            <Doughnut data={caseStatusData} options={doughnutOptions} />
          </div>
        </div>

        {/* Hourly Call Density Bar Chart (Crime Window) */}
        <div className="cyber-card rounded-2xl p-5 border border-police-700 lg:col-span-2 flex flex-col">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
            <span>Hourly Call & Tower Activity (Crime Window Timeline)</span>
            <span className="text-[10px] text-police-cyan font-mono">00:00 - 23:00 HRS</span>
          </h3>
          <div className="relative flex-1 min-h-[220px]">
            <Bar data={hourlyActivityData} options={chartOptions} />
          </div>
        </div>

      </div>

      {/* SECOND CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Crime Category Distribution */}
        <div className="cyber-card rounded-2xl p-5 border border-police-700">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
            Crime Category Distribution
          </h3>
          <div className="relative h-[220px]">
            <Bar data={categoryData} options={chartOptions} />
          </div>
        </div>

        {/* Cross-Case Syndicate Matches Table */}
        <div className="cyber-card rounded-2xl p-5 border border-purple-500/40 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-purple-400" />
              <span>Cross-Case Suspect Linkage Matrix</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              {stats.multiCaseSuspects?.length || 0} Multiple-Case Targets
            </span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[200px] divide-y divide-police-800/80 pr-1 text-xs">
            {stats.multiCaseSuspects && stats.multiCaseSuspects.length > 0 ? (
              stats.multiCaseSuspects.map((s, idx) => (
                <div key={idx} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-police-cyan">+91 {s.phoneNumber}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-300 border border-red-500/40">
                      {s.riskLevel} Risk
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    <span className="font-semibold">{s.name}</span> {s.alias ? `("${s.alias}")` : ''}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(s.casesInvolved || []).map((c, cIdx) => (
                      <span
                        key={cIdx}
                        onClick={() => c.caseId && onSelectCase(c.caseId)}
                        className="px-2 py-0.5 rounded bg-police-800 hover:bg-police-700 text-[10px] font-mono text-slate-300 cursor-pointer border border-police-700 transition-colors"
                      >
                        📁 {c.caseNumber}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500 text-xs font-mono">
                No multi-case suspect links detected yet.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* OFFICER MANAGEMENT & AUDIT LOGS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Registered Officers */}
        <div className="cyber-card rounded-2xl p-5 border border-police-700">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-police-cyan" />
              <span>Registered Investigating Officers ({users.length})</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">COMMAND ACCESS</span>
          </h3>

          <div className="overflow-y-auto max-h-60 border border-police-800 rounded-xl bg-police-950/60">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-police-900 border-b border-police-700 text-[10px] font-mono uppercase text-slate-400">
                <tr>
                  <th className="py-2 px-3">Officer Name</th>
                  <th className="py-2 px-3">Badge No</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-police-800/60 font-mono text-[11px]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-police-900/40">
                    <td className="py-2 px-3 font-sans font-semibold text-white">{u.name}</td>
                    <td className="py-2 px-3 text-police-cyan">{u.badgeNumber || 'IO-7712'}</td>
                    <td className="py-2 px-3 text-slate-300 font-sans">{u.department || 'Investigation'}</td>
                    <td className="py-2 px-3">
                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                        u.role === 'admin' ? 'bg-purple-950 text-purple-300 border border-purple-600/40' : 'bg-blue-950 text-blue-300 border border-blue-600/40'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Activity Logs */}
        <div className="cyber-card rounded-2xl p-5 border border-police-700">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Real-Time Audit & Activity Log</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 animate-pulse">● LIVE FEED</span>
          </h3>

          <div className="overflow-y-auto max-h-60 space-y-2 pr-1 text-xs">
            {auditLogs.slice(0, 15).map((log) => (
              <div key={log.id} className="p-2 rounded-lg bg-police-950/80 border border-police-800 flex items-start space-x-2.5">
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-police-800 text-police-cyan flex-shrink-0">
                  {log.action}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-200 text-[11px] truncate">{log.details}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-0.5">
                    <span>Officer: {log.officerName}</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString('en-IN')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
