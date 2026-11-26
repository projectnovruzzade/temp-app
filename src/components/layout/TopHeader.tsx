import React from 'react';
import { Menu, Plus, RotateCcw, OctagonAlert } from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { NavSection } from '../../types/loan';

const TITLES: Record<NavSection, string> = {
  dashboard: 'İdarə paneli',
  applications: 'Kredit müraciətləri',
  'communication-agent': 'Müştəri ilə kommunikasiya agenti',
  'document-agent': 'Sənəd agenti',
  'risk-agent': 'Risk agenti',
  'memorandum-agent': 'Memorandum agenti',
  'supervisor-agent': 'Nəzarətçi agent',
  'credit-analyst': 'Kredit analitiki',
  'credit-committee': 'Kredit komitəsi',
  'audit-monitoring': 'Audit və monitorinq',
};

export const TopHeader: React.FC<{
  onOpenMobileNav: () => void;
  onOpenNewModal: () => void;
}> = ({ onOpenMobileNav, onOpenNewModal }) => {
  const {
    activeNav,
    emergencyStop,
    setActiveNav,
    resetAllScenarios,
  } = useLoanSystem();

  return (
    <header className="no-print h-16 px-4 lg:px-6 bg-[#111827] border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileNav}
          className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
          aria-label="Menyunu aç"
        >
          <Menu className="w-5 h-5" />
        </button>

        <h1 className="text-base sm:text-lg font-semibold text-white truncate">
          {TITLES[activeNav]}
        </h1>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {emergencyStop && (
          <button
            onClick={() => setActiveNav('supervisor-agent')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 whitespace-nowrap shrink-0"
          >
            <OctagonAlert className="w-3.5 h-3.5" />
            <span>Sistem Dayandırılıb</span>
          </button>
        )}

        <button
          onClick={resetAllScenarios}
          title="Sintetik ssenariləri sıfırla"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#1E293B] text-slate-200 hover:text-white hover:border-slate-600 text-xs font-medium whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Ssenariləri sıfırla</span>
        </button>

        <button
          onClick={onOpenNewModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-blue-600 text-white text-xs font-medium whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni müraciət</span>
        </button>
      </div>
    </header>
  );
};
