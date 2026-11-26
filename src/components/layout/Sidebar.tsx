import React from 'react';
import {
  Activity,
  Briefcase,
  ClipboardCheck,
  FileCheck2,
  FileSpreadsheet,
  Gavel,
  LayoutDashboard,
  MessageSquareText,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { NavSection } from '../../types/loan';

const NAV_ITEMS: { id: NavSection; label: string; group: 'Ümumi' | '5 AI Agenti' | 'İnsan Nəzarəti'; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'İdarə paneli', group: 'Ümumi', icon: LayoutDashboard },
  { id: 'applications', label: 'Kredit müraciətləri', group: 'Ümumi', icon: Briefcase },
  { id: 'communication-agent', label: 'Müştəri ilə kommunikasiya agenti', group: '5 AI Agenti', icon: MessageSquareText },
  { id: 'document-agent', label: 'Sənəd agenti', group: '5 AI Agenti', icon: FileCheck2 },
  { id: 'risk-agent', label: 'Risk agenti', group: '5 AI Agenti', icon: ShieldAlert },
  { id: 'memorandum-agent', label: 'Memorandum agenti', group: '5 AI Agenti', icon: FileSpreadsheet },
  { id: 'supervisor-agent', label: 'Nəzarətçi agent', group: '5 AI Agenti', icon: ShieldCheck },
  { id: 'credit-analyst', label: 'Kredit analitiki', group: 'İnsan Nəzarəti', icon: ClipboardCheck },
  { id: 'credit-committee', label: 'Kredit komitəsi', group: 'İnsan Nəzarəti', icon: Gavel },
  { id: 'audit-monitoring', label: 'Audit və monitorinq', group: 'İnsan Nəzarəti', icon: Activity },
];

export const Sidebar: React.FC<{
  mobileOpen: boolean;
  onCloseMobile: () => void;
}> = ({ mobileOpen, onCloseMobile }) => {
  const { activeNav, setActiveNav, emergencyStop, applications } = useLoanSystem();

  const escalatedCount = applications.filter((a) => a.supervisorCheck?.escalatedToAnalyst).length;
  const incompleteCount = applications.filter((a) => a.documentStatus === 'Natamam / Oxunmur').length;

  const groups: ('Ümumi' | '5 AI Agenti' | 'İnsan Nəzarəti')[] = [
    'Ümumi',
    '5 AI Agenti',
    'İnsan Nəzarəti',
  ];

  const handleSelect = (id: NavSection) => {
    setActiveNav(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-50 w-[272px] shrink-0 bg-[#111827] border-r border-slate-800 flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] flex items-center justify-center text-white font-bold text-sm shrink-0">
              XB
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white tracking-tight truncate">
                Xəzri Bank
              </div>
              <div className="text-[11px] text-[#D4AF37] truncate">
                AI KOB Kredit Sistemi
              </div>
            </div>
          </div>

          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            aria-label="Menyunu bağla"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((group) => (
            <div key={group}>
              <div className="px-3 mb-1.5 text-[11px] font-medium text-slate-500">
                {group}
              </div>
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.id;
                  const showBadgeCount =
                    item.id === 'supervisor-agent' && escalatedCount > 0
                      ? escalatedCount
                      : item.id === 'communication-agent' && incompleteCount > 0
                        ? incompleteCount
                        : null;

                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left text-[13px] transition-colors ${
                        isActive
                          ? 'bg-[#3B82F6]/15 text-white font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/70 font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#3B82F6]' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {showBadgeCount !== null && (
                        <span className="font-mono tabular-nums text-[11px] text-amber-400 shrink-0">
                          {showBadgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2 text-xs">
          <div className="text-slate-400">
            Rejim: <span className="text-slate-200 font-medium">Sintetik Demo</span>
          </div>
          {emergencyStop ? (
            <button
              onClick={() => handleSelect('supervisor-agent')}
              className="w-full py-2 px-3 rounded-lg bg-rose-950/70 border border-rose-700 text-rose-200 font-medium text-left hover:bg-rose-900/70"
            >
              Fövqəladə dayandırma aktivdir
            </button>
          ) : (
            <div className="text-[11px] text-slate-500">
              İnsan nəzarəti: Məcburi (LOS / Komitə)
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
