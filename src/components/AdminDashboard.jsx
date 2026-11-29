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
        <Activity className="w-8 h-8 text-blue-500 animate-spin mb-2" />
        <p className="text-sm">Loading analytics...</p>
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
        borderColor: '#0f172a',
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
        backgroundColor: 'rgba(59, 130, 246, 0.7)',
        borderColor: '#2563EB',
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
        ticks: { color: '#64748B', font: { size: 10, family: 'Inter' } },
        grid: { color: 'rgba(51, 65, 85, 0.3)' }
      },
      y: {
        ticks: { color: '#64748B', font: { size: 10, family: 'Inter' } },
        grid: { color: 'rgba(51, 65, 85, 0.3)' }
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
      <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-white tracking-tight">
                Admin Command & Intelligence Analytics
              </h1>
              <span className="px-2 py-0.5 text-xs font-medium bg-purple-950 text-purple-300 border border-purple-800 rounded">
                Admin Portal
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Case metrics, suspect linkages, and audit logs
            </p>
          </div>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={refreshing}
          className="flex items-center space-x-2 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-750 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-400' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        
        {/* Total Cases */}
        <div className="bg-gradient-to-br from-blue-950/30 to-slate-900 p-4 rounded-xl border border-blue-800/40 hover:border-blue-700/60 transition-all shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">Total Cases</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <FolderKanban className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white">{stats.totalCases}</div>
          <p className="text-[10px] text-slate-400 mt-1">Investigation files</p>
        </div>

        {/* Suspects Identified */}
        <div className="bg-gradient-to-br from-rose-950/30 to-slate-900 p-4 rounded-xl border border-rose-800/40 hover:border-rose-700/60 transition-all shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">Suspects</span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-400">{stats.totalSuspects}</div>
          <p className="text-[10px] text-slate-400 mt-1">
            in {stats.suspectIdentifiedCases} active cases
          </p>
        </div>

        {/* Pending Investigation */}
        <div className="bg-gradient-to-br from-amber-950/30 to-slate-900 p-4 rounded-xl border border-amber-800/40 hover:border-amber-700/60 transition-all shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Pending</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-300">{stats.activeCases}</div>
          <p className="text-[10px] text-slate-400 mt-1">Under investigation</p>
        </div>

        {/* Solved Cases */}
        <div className="bg-gradient-to-br from-emerald-950/30 to-slate-900 p-4 rounded-xl border border-emerald-800/40 hover:border-emerald-700/60 transition-all shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">Solved</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-300">{stats.closedCases}</div>
          <p className="text-[10px] text-slate-400 mt-1">Investigation complete</p>
        </div>

        {/* Cross Case Matches */}
        <div className="bg-gradient-to-br from-purple-950/30 to-slate-900 p-4 rounded-xl border border-purple-800/40 hover:border-purple-700/60 transition-all shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-300">Cross-Links</span>
            <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-purple-300">{stats.multiCaseSuspectsCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Interlinked suspects</p>
        </div>

        {/* Total CDR Rows */}
        <div className="bg-gradient-to-br from-sky-950/30 to-slate-900 p-4 rounded-xl border border-sky-800/40 hover:border-sky-700/60 transition-all shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">CDR Rows</span>
            <div className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-sky-400">{stats.totalCDRRecords}</div>
          <p className="text-[10px] text-slate-400 mt-1">Total logs processed</p>
        </div>

      </div>

      {/* CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Case Status Donut Chart */}
        <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-sm flex flex-col">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
            <span>Case Resolution Status</span>
            <span className="text-[10px] text-slate-400">Real-Time</span>
          </h3>
          <div className="relative flex-1 min-h-[220px]">
            <Doughnut data={caseStatusData} options={doughnutOptions} />
          </div>
        </div>

        {/* Hourly Call Density Bar Chart (Crime Window) */}
        <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-sm lg:col-span-2 flex flex-col">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
            <span>Hourly Call & Activity Density</span>
            <span className="text-[10px] text-slate-400">00:00 - 23:00 hrs</span>
          </h3>
          <div className="relative flex-1 min-h-[220px]">
            <Bar data={hourlyActivityData} options={chartOptions} />
          </div>
        </div>

      </div>

      {/* SECOND CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Crime Category Distribution */}
        <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
            Crime Category Distribution
          </h3>
          <div className="relative h-[220px]">
            <Bar data={categoryData} options={chartOptions} />
          </div>
        </div>

        {/* Cross-Case Syndicate Matches Table */}
        <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Cross-Case Suspect Linkage Matrix</span>
            </h3>
            <span className="text-[10px] text-slate-400">
              {stats.multiCaseSuspects?.length || 0} Targets
            </span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[200px] divide-y divide-slate-800 pr-1 text-xs">
            {stats.multiCaseSuspects && stats.multiCaseSuspects.length > 0 ? (
              stats.multiCaseSuspects.map((s, idx) => (
                <div key={idx} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-blue-400">+91 {s.phoneNumber}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      {s.riskLevel} Risk
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    <span className="font-medium text-slate-200">{s.name}</span> {s.alias ? `("${s.alias}")` : ''}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(s.casesInvolved || []).map((c, cIdx) => (
                      <span
                        key={cIdx}
                        onClick={() => c.caseId && onSelectCase(c.caseId)}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-750 text-[10px] text-slate-300 cursor-pointer border border-slate-750 transition-colors"
                        title="Click to view case"
                      >
                        {c.caseNumber}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center py-8 text-slate-500 text-xs">
                No cross-case suspect overlaps detected.
              </p>
            )}
          </div>
        </div>

      </div>

      {/* BOTTOM ROW: OFFICERS & AUDIT LOGS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Registered Officers */}
        <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-blue-400" />
              <span>Registered Investigating Officers ({users.length})</span>
            </div>
          </h3>

          <div className="overflow-y-auto max-h-60 border border-slate-800 rounded-lg bg-slate-950/60">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-950/80 border-b border-slate-800 text-[10px] uppercase text-slate-400">
                <tr>
                  <th className="py-2 px-3">Officer Name</th>
                  <th className="py-2 px-3">Badge No</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-[11px]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-850/50">
                    <td className="py-2 px-3 font-medium text-white">{u.name}</td>
                    <td className="py-2 px-3 text-blue-400">{u.badgeNumber || 'IO-7712'}</td>
                    <td className="py-2 px-3 text-slate-300">{u.department || 'Investigation'}</td>
                    <td className="py-2 px-3">
                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-medium uppercase ${
                        u.role === 'admin' ? 'bg-purple-950 text-purple-300 border border-purple-800' : 'bg-slate-800 text-slate-300 border border-slate-700'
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
        <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Audit & Activity Log</span>
            </div>
            <span className="text-[10px] text-emerald-400">Live</span>
          </h3>

          <div className="overflow-y-auto max-h-60 space-y-2 pr-1 text-xs">
            {auditLogs.slice(0, 15).map((log) => {
              const action = (log.action || '').toUpperCase();
              let badgeStyle = 'bg-slate-800 text-slate-300 border-slate-700';
              if (action.includes('LOGIN')) {
                badgeStyle = 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60';
              } else if (action.includes('UPLOAD')) {
                badgeStyle = 'bg-blue-950/70 text-blue-300 border-blue-800/60';
              } else if (action.includes('SUSPECT')) {
                badgeStyle = 'bg-rose-950/70 text-rose-300 border-rose-800/60';
              } else if (action.includes('CASE')) {
                badgeStyle = 'bg-amber-950/70 text-amber-300 border-amber-800/60';
              } else if (action.includes('DELETE') || action.includes('CLEAR')) {
                badgeStyle = 'bg-red-950/70 text-red-300 border-red-800/60';
              }

              return (
                <div key={log.id} className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 flex items-start space-x-2.5 hover:bg-slate-950/90 transition-colors">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border flex-shrink-0 ${badgeStyle}`}>
                    {log.action}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-200 text-xs truncate font-medium">{log.details}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                      <span>IO: <strong className="text-slate-300">{log.officerName}</strong></span>
                      <span>{new Date(log.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
