import React from 'react';
import { Shield, FolderKanban, Users, BarChart3, Plus, LogOut, User, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar({
  currentView,
  setCurrentView,
  selectedCase,
  setSelectedCase,
  cases,
  onOpenCreateModal,
  onOpenUploadModal
}) {
  const { user, isAdmin, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 border-b border-slate-800 shadow-sm backdrop-blur-sm">
      <div className="max-w-[1750px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand & Emblem */}
          <div
            className="flex items-center space-x-3 cursor-pointer group"
            onClick={() => setCurrentView('cases')}
          >
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm shadow-blue-500/10 group-hover:from-blue-500 group-hover:to-indigo-600 transition-all">
              <ShieldCheck className="w-5 h-5 text-white stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-base font-bold tracking-tight text-white">
                  CDR <span className="text-blue-400">Analyser</span>
                </span>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-blue-950/80 text-blue-300 border border-blue-800/50 rounded-md">
                  POLICE INTEL
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Telecom Surveillance & Geospatial Analysis
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1.5">
            <button
              onClick={() => setCurrentView('cases')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                currentView === 'cases' || currentView === 'case-details'
                  ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
              }`}
            >
              <FolderKanban className="w-4 h-4 text-blue-400" />
              <span>Investigation Cases</span>
            </button>

            <button
              onClick={() => setCurrentView('suspects')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                currentView === 'suspects'
                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
              }`}
            >
              <Users className="w-4 h-4 text-rose-400" />
              <span>Suspect Watchlist</span>
            </button>

            {isAdmin && (
              <button
                onClick={() => setCurrentView('admin')}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  currentView === 'admin'
                    ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-indigo-400" />
                <span>Admin Command</span>
              </button>
            )}
          </nav>

          {/* User Profile & Actions */}
          <div className="flex items-center space-x-3">
            
            {/* Create Case Button - Only for Officers */}
            {!isAdmin && (
              <button
                onClick={onOpenCreateModal}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>New Case</span>
              </button>
            )}

            {/* Officer / Admin Badge & Identity */}
            <div className="flex items-center pl-3 border-l border-slate-800 space-x-3">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-semibold text-slate-100 flex items-center justify-end space-x-1.5">
                  <span>{user?.name || 'Investigation Officer'}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                    isAdmin
                      ? 'bg-indigo-950/80 text-indigo-300 border border-indigo-700/60'
                      : 'bg-blue-950/80 text-blue-300 border border-blue-700/60'
                  }`}>
                    {isAdmin ? 'Admin' : 'Officer'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Badge: <span className="text-slate-300 font-medium">{user?.badgeNumber || 'IO-7712'}</span>
                </div>
              </div>

              <button
                onClick={logout}
                title="Sign Out of Platform"
                className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400 hover:bg-slate-750 transition-colors border border-slate-700/60"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

          </div>

        </div>
      </div>
    </header>
  );
}
