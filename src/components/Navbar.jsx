import React from 'react';
import { Shield, FolderKanban, Users, BarChart3, Plus, LogOut, User, Radio, FileSpreadsheet } from 'lucide-react';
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
    <header className="sticky top-0 z-40 bg-police-900/90 backdrop-blur-md border-b border-police-700/60 shadow-lg">
      <div className="max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand & Logo */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setCurrentView('cases')}>
            <div className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-police-800 border border-police-cyan/40 text-police-cyan shadow-glow-cyan">
              <Shield className="w-6 h-6 animate-pulse" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-police-950"></span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-lg font-extrabold tracking-wider text-white">
                  CDR <span className="text-police-cyan">ANALYSER</span>
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold tracking-widest bg-police-cyan/10 text-police-cyan border border-police-cyan/30 rounded">
                  v2.5 PRO
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono tracking-tight">
                CRIME INTELLIGENCE & GEOSPATIAL RADAR
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            <button
              onClick={() => setCurrentView('cases')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                currentView === 'cases' || currentView === 'case-details'
                  ? 'bg-police-cyan/15 text-police-cyan border border-police-cyan/40 shadow-glow-cyan'
                  : 'text-slate-300 hover:text-white hover:bg-police-800/60'
              }`}
            >
              <FolderKanban className="w-4 h-4" />
              <span>Case Workspace</span>
            </button>

            <button
              onClick={() => setCurrentView('suspects')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                currentView === 'suspects'
                  ? 'bg-red-500/15 text-red-400 border border-red-500/40 shadow-glow-danger'
                  : 'text-slate-300 hover:text-white hover:bg-police-800/60'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Suspect Intelligence</span>
            </button>

            {isAdmin && (
              <button
                onClick={() => setCurrentView('admin')}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                  currentView === 'admin'
                    ? 'bg-purple-500/15 text-purple-400 border border-purple-500/40 shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-police-800/60'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Admin Command</span>
              </button>
            )}
          </nav>

          {/* Action Buttons & Profile */}
          <div className="flex items-center space-x-3">
            
            {/* Create Case Button - Only for Officers */}
            {!isAdmin && (
              <button
                onClick={onOpenCreateModal}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-police-cyan text-police-950 hover:bg-cyan-300 transition-all shadow-glow-cyan"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Create Case</span>
              </button>
            )}

            {/* User Profile Pill */}
            <div className="flex items-center pl-2 border-l border-police-700 space-x-3">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-slate-100 flex items-center justify-end space-x-1.5">
                  <span>{user?.name || 'Officer'}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-semibold ${
                    isAdmin ? 'bg-purple-900/60 text-purple-300 border border-purple-600/40' : 'bg-blue-900/60 text-blue-300 border border-blue-600/40'
                  }`}>
                    {user?.role?.toUpperCase()}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 font-mono">
                  {user?.badgeNumber || 'IO-POLICE'}
                </div>
              </div>

              <button
                onClick={logout}
                title="Log Out"
                className="p-2 rounded-lg bg-police-800/80 text-slate-400 hover:text-red-400 hover:bg-police-700/80 transition-colors"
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
