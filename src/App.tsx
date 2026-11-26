import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, OctagonAlert, X } from 'lucide-react';
import { LoanSystemProvider, useLoanSystem } from './context/LoanSystemContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { NewApplicationModal } from './components/shared/NewApplicationModal';
import { DashboardView } from './components/views/DashboardView';
import { ApplicationsView } from './components/views/ApplicationsView';
import { CommunicationAgentView } from './components/views/CommunicationAgentView';
import { DocumentAgentView } from './components/views/DocumentAgentView';
import { RiskAgentView } from './components/views/RiskAgentView';
import { MemorandumAgentView } from './components/views/MemorandumAgentView';
import { SupervisorAgentView } from './components/views/SupervisorAgentView';
import { CreditAnalystView } from './components/views/CreditAnalystView';
import { CreditCommitteeView } from './components/views/CreditCommitteeView';
import { AuditMonitoringView } from './components/views/AuditMonitoringView';

const WorkspaceShell: React.FC = () => {
  const {
    activeNav,
    setActiveNav,
    emergencyStop,
    emergencyStopReason,
    processingStage,
    aiError,
    clearAiError,
    toastMessage,
    dismissToast,
    selectedAppId,
    runDocumentAgent,
  } = useLoanSystem();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [newAppModalOpen, setNewAppModalOpen] = useState(false);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(dismissToast, 5500);
    return () => clearTimeout(timer);
  }, [toastMessage, dismissToast]);

  const renderActiveView = () => {
    switch (activeNav) {
      case 'dashboard':
        return <DashboardView />;
      case 'applications':
        return <ApplicationsView />;
      case 'communication-agent':
        return <CommunicationAgentView />;
      case 'document-agent':
        return <DocumentAgentView />;
      case 'risk-agent':
        return <RiskAgentView />;
      case 'memorandum-agent':
        return <MemorandumAgentView />;
      case 'supervisor-agent':
        return <SupervisorAgentView />;
      case 'credit-analyst':
        return <CreditAnalystView />;
      case 'credit-committee':
        return <CreditCommitteeView />;
      case 'audit-monitoring':
        return <AuditMonitoringView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex">
      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={() => setMobileNavOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenNewModal={() => setNewAppModalOpen(true)}
        />

        {/* Emergency Stop Global Alert Banner */}
        {emergencyStop && (
          <div className="no-print bg-rose-950 border-b border-rose-700 px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-100">
            <div className="flex items-center gap-2">
              <OctagonAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                <strong>Qırmızı düymə aktivdir:</strong> {emergencyStopReason}
              </span>
            </div>
            <button
              onClick={() => setActiveNav('supervisor-agent')}
              className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-medium"
            >
              Nəzarətçi panelində bərpa et
            </button>
          </div>
        )}

        {/* Active Processing Indicator */}
        {processingStage && (
          <div className="no-print bg-[#1E293B] border-b border-[#3B82F6]/40 px-6 py-2 flex items-center gap-2.5 text-xs text-blue-200">
            <Loader2 className="w-4 h-4 text-[#3B82F6] animate-spin shrink-0" />
            <span>{processingStage}</span>
          </div>
        )}

        {/* Honest AI Error Banner */}
        {aiError && (
          <div className="no-print mx-4 lg:mx-6 mt-4 p-4 rounded-xl bg-rose-950/50 border border-rose-700 flex items-start justify-between gap-3 text-xs text-rose-100">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold text-rose-200">AI Xidmət Bildirişi</div>
                <p>{aiError}</p>
                <div className="text-slate-300">
                  Qeyd: Əgər API açarı tənzimlənməyibsə, agent panellərindəki "Sintetik qayda ilə yoxla / hesabla" düyməsindən istifadə edərək demonstrasiya axınını sınaqdan keçirə bilərsiniz.
                </div>
              </div>
            </div>
            <button
              onClick={clearAiError}
              className="p-1 text-rose-300 hover:text-white"
              aria-label="Bildirişi bağla"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {renderActiveView()}
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="no-print fixed bottom-5 right-5 z-50 max-w-md bg-[#111827] border border-slate-700 rounded-xl px-4 py-3 shadow-xl flex items-start gap-3 text-xs">
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                toastMessage.type === 'error' ? 'text-rose-400' : 'text-amber-400'
              }`}
            />
          )}
          <span className="text-slate-100 leading-relaxed">{toastMessage.text}</span>
          <button onClick={dismissToast} className="text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <NewApplicationModal
        open={newAppModalOpen}
        onClose={() => setNewAppModalOpen(false)}
        onCreated={async (newId) => {
          setActiveNav('document-agent');
          if (!emergencyStop && newId) {
            await runDocumentAgent(newId, false);
          }
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <LoanSystemProvider>
      <WorkspaceShell />
    </LoanSystemProvider>
  );
}
