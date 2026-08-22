import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { CasesList } from './components/CasesList';
import { CaseDetails } from './components/CaseDetails';
import { SuspectDatabase } from './components/SuspectDatabase';
import { AdminDashboard } from './components/AdminDashboard';
import { CaseModal } from './components/CaseModal';
import { LoginModal } from './components/LoginModal';
import { api } from './utils/api';

function AppContent() {
  const { isAuthenticated, loading } = useAuth();

  // Navigation & View state
  const [currentView, setCurrentView] = useState('cases'); // 'cases' | 'case-details' | 'suspects' | 'admin'
  const [selectedCaseId, setSelectedCaseId] = useState(null);

  // Global Data state
  const [cases, setCases] = useState([]);
  const [suspects, setSuspects] = useState([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const fetchCases = async () => {
    try {
      const res = await api.getCases();
      if (res.success) {
        setCases(res.cases || []);
      }
    } catch (err) {
      console.error('Error fetching cases:', err);
    }
  };

  const fetchSuspects = async () => {
    try {
      const res = await api.getSuspects();
      if (res.success) {
        setSuspects(res.suspects || []);
      }
    } catch (err) {
      console.error('Error fetching suspects:', err);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchCases();
      fetchSuspects();
    }
  }, [isAuthenticated]);

  const handleSelectCase = (caseId) => {
    setSelectedCaseId(caseId);
    setCurrentView('case-details');
  };

  const handleCreateCase = async (caseData) => {
    const res = await api.createCase(caseData);
    if (res.success && res.case) {
      await fetchCases();
      handleSelectCase(res.case.id);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-police-950 text-slate-100 font-mono">
        <div className="w-10 h-10 rounded-full border-2 border-police-cyan border-t-transparent animate-spin mb-4"></div>
        <p className="text-sm tracking-wider text-police-cyan">INITIALIZING CYBER INTEL ENVIRONMENT...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginModal />;
  }

  return (
    <div className="min-h-screen bg-police-950 flex flex-col text-slate-100 selection:bg-police-cyan selection:text-police-950">
      
      {/* Top Law Enforcement Header */}
      <Navbar
        currentView={currentView}
        setCurrentView={(view) => {
          setCurrentView(view);
          if (view === 'cases') setSelectedCaseId(null);
        }}
        selectedCase={cases.find((c) => c.id === selectedCaseId)}
        cases={cases}
        onOpenCreateModal={() => setIsCreateModalOpen(true)}
      />

      {/* Main View Router */}
      <main className="flex-1 overflow-x-hidden">
        {currentView === 'cases' && (
          <CasesList
            cases={cases}
            onSelectCase={handleSelectCase}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
            onRefreshCases={fetchCases}
            suspects={suspects}
          />
        )}

        {currentView === 'case-details' && selectedCaseId && (
          <CaseDetails
            caseId={selectedCaseId}
            onBack={() => {
              setCurrentView('cases');
              setSelectedCaseId(null);
              fetchCases();
            }}
            suspects={suspects}
            onRefreshSuspects={fetchSuspects}
          />
        )}

        {currentView === 'suspects' && (
          <SuspectDatabase
            suspects={suspects}
            onSelectCase={handleSelectCase}
            onRefreshSuspects={fetchSuspects}
          />
        )}

        {currentView === 'admin' && (
          <AdminDashboard onSelectCase={handleSelectCase} />
        )}
      </main>

      {/* Create Case Modal */}
      <CaseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateCase={handleCreateCase}
      />

    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
