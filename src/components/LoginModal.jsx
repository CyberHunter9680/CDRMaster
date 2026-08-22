import React, { useState } from 'react';
import { Shield, Lock, Mail, User, BadgeAlert, AlertCircle, ArrowRight, UserPlus, Radio } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginModal() {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [badgeNumber, setBadgeNumber] = useState('');
  const [department, setDepartment] = useState('Crime Branch / Special Cell');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(email, password);
      if (!res.success) {
        setError(res.error || 'Authentication failed');
      }
    } catch (err) {
      setError(err.message || 'Login error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await register({
        name,
        email,
        password,
        badgeNumber,
        department,
        role: 'officer'
      });
      if (!res.success) {
        setError(res.error || 'Registration failed');
      }
    } catch (err) {
      setError(err.message || 'Registration error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Logins
  const fillDemoAdmin = () => {
    setEmail('admin@police.gov.in');
    setPassword('admin123');
    setIsRegister(false);
    setError('');
  };

  const fillDemoOfficer = () => {
    setEmail('officer@police.gov.in');
    setPassword('officer123');
    setIsRegister(false);
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-police-950/95 backdrop-blur-lg text-slate-100">
      
      {/* Background Cyber Grid Lines */}
      <div className="absolute inset-0 bg-[radial-gradient(#1c2541_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />

      <div className="relative w-full max-w-md cyber-card-glow rounded-3xl p-8 border border-police-cyan/40 shadow-2xl z-10">
        
        {/* Police Badge Emblem */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-police-900 border-2 border-police-cyan/60 text-police-cyan shadow-glow-cyan mb-3">
            <Shield className="w-9 h-9 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full ring-2 ring-police-950"></span>
          </div>

          <h1 className="text-2xl font-black tracking-wider text-white">
            CDR <span className="text-police-cyan">ANALYSER</span>
          </h1>
          <p className="text-xs text-slate-400 font-mono tracking-widest uppercase mt-0.5">
            LAW ENFORCEMENT & INTELLIGENCE RADAR
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-xl bg-police-950 p-1 mb-5 border border-police-700">
          <button
            onClick={() => {
              setIsRegister(false);
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-extrabold uppercase tracking-wider rounded-lg transition-all ${
              !isRegister
                ? 'bg-police-cyan text-police-950 shadow-glow-cyan'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Officer / Admin Login
          </button>

          <button
            onClick={() => {
              setIsRegister(true);
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-extrabold uppercase tracking-wider rounded-lg transition-all ${
              isRegister
                ? 'bg-police-cyan text-police-950 shadow-glow-cyan'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Register Officer
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/60 text-red-300 text-xs flex items-center space-x-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        {!isRegister ? (
          /* LOGIN FORM */
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Official Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. officer@police.gov.in"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Security Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-3 text-xs font-extrabold uppercase tracking-wider bg-police-cyan hover:bg-cyan-300 text-police-950 rounded-xl transition-all shadow-glow-cyan disabled:opacity-50 mt-2"
            >
              <span>{loading ? 'Authenticating...' : 'Access Intelligence System'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          /* REGISTRATION FORM */
          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                Full Officer Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Inspector Rajesh Kumar"
                required
                className="w-full px-3 py-2 text-xs rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Badge / Officer ID
                </label>
                <input
                  type="text"
                  value={badgeNumber}
                  onChange={(e) => setBadgeNumber(e.target.value)}
                  placeholder="e.g. DEL-POL-5521"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Department / Cell
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Cyber Cell"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                Official Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@police.gov.in"
                required
                className="w-full px-3 py-2 text-xs rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-3 py-2 text-xs rounded-lg bg-police-950 border border-police-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-police-cyan font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-2.5 text-xs font-extrabold uppercase tracking-wider bg-police-cyan hover:bg-cyan-300 text-police-950 rounded-xl transition-all shadow-glow-cyan disabled:opacity-50 mt-3"
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Creating Account...' : 'Register Officer Profile'}</span>
            </button>
          </form>
        )}

        {/* Quick Demo Credentials Footer */}
        <div className="mt-6 pt-4 border-t border-police-700/80 text-center">
          <div className="text-[11px] font-mono text-slate-400 mb-2 uppercase tracking-wider">
            Quick 1-Click Demo Login:
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={fillDemoAdmin}
              className="px-3 py-1.5 rounded-lg bg-purple-950/80 hover:bg-purple-900 border border-purple-500/40 text-[11px] font-bold text-purple-300 transition-colors"
            >
              👑 Admin Login
            </button>

            <button
              type="button"
              onClick={fillDemoOfficer}
              className="px-3 py-1.5 rounded-lg bg-blue-950/80 hover:bg-blue-900 border border-blue-500/40 text-[11px] font-bold text-blue-300 transition-colors"
            >
              👮 Officer Login
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
