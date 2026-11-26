import React from 'react';
import {
  ArrowRight,
  Play,
  RotateCcw,
  ShieldAlert,
  FileCheck2,
  MessageSquareText,
  FileSpreadsheet,
  ShieldCheck,
} from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { StatusLabel, WorkflowStepper } from '../shared/StatusHelpers';
import { NavSection } from '../../types/loan';

export const DashboardView: React.FC = () => {
  const {
    applications,
    selectedApp,
    setSelectedAppId,
    setActiveNav,
    agentMonitoring,
    auditLogs,
    resetSingleScenario,
    runFullPipeline,
    emergencyStop,
    processingAppId,
  } = useLoanSystem();

  const totalVolume = applications.reduce((acc, a) => acc + a.requestedAmountAzn, 0);
  const completedCount = applications.filter((a) => a.finalDecision !== 'Gözləyir').length;
  const highRiskCount = applications.filter((a) => a.riskStatus === 'Yüksək risk').length;
  const escalatedCount = applications.filter((a) => a.supervisorCheck?.escalatedToAnalyst).length;

  const agentLinks: Record<string, NavSection> = {
    comm: 'communication-agent',
    doc: 'document-agent',
    risk: 'risk-agent',
    memo: 'memorandum-agent',
    sup: 'supervisor-agent',
  };

  const agentIcons: Record<string, React.ComponentType<{ className?: string }>> = {
    comm: MessageSquareText,
    doc: FileCheck2,
    risk: ShieldAlert,
    memo: FileSpreadsheet,
    sup: ShieldCheck,
  };

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Aktiv KOB müraciətləri</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-white font-mono tabular-nums">
              {applications.length}
            </span>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {totalVolume.toLocaleString('az-AZ')} AZN
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Sintetik demo portfeli · Hamısı izlənilir
          </div>
        </div>

        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">İnsan qərarı gözləyən</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-[#D4AF37] font-mono tabular-nums">
              {applications.length - completedCount}
            </span>
            <span className="text-xs text-slate-400">
              Tamamlanmış: {completedCount}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Yekun qərar yalnız Komitəyə məxsusdur
          </div>
        </div>

        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Yüksək risk siqnalları</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-rose-400 font-mono tabular-nums">
              {highRiskCount}
            </span>
            <span className="text-xs text-slate-400">&gt;30% dövriyyə / AKB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Mənbə istinadlı izahatlarla
          </div>
        </div>

        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Nəzarətçi eskalasiyaları</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-amber-400 font-mono tabular-nums">
              {escalatedCount}
            </span>
            <span className="text-xs text-slate-400">
              Sistem: {emergencyStop ? 'Dayandırılıb' : 'Aktiv'}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Siyasət və təhlükəsizlik nəzarəti
          </div>
        </div>
      </div>

      {/* 5 Interconnected Agents Pipeline */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              5 Qarşılıqlı Əlaqəli AI Agenti Arxitekturası
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Bütün agentlər eyni müraciət bazası üzərində ardıcıl və nəzarətli işləyir.
            </p>
          </div>
          <button
            onClick={() => setActiveNav('supervisor-agent')}
            className="text-xs font-medium text-[#3B82F6] hover:underline whitespace-nowrap"
          >
            Nəzarətçi panelinə keç →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {agentMonitoring.map((agent, idx) => {
            const Icon = agentIcons[agent.agentId];
            return (
              <button
                key={agent.agentId}
                onClick={() => setActiveNav(agentLinks[agent.agentId])}
                className="text-left bg-[#0B1120] hover:bg-[#0B1120]/80 border border-slate-800 hover:border-slate-700 rounded-xl p-4 transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-mono text-slate-500">
                      0{idx + 1}. Agent
                    </span>
                    <Icon className="w-4 h-4 text-[#3B82F6]" />
                  </div>
                  <div className="text-sm font-semibold text-white leading-snug">
                    {agent.name}
                  </div>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                    {agent.lastResultSummary}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <StatusLabel status={agent.status} />
                  <span className="font-mono tabular-nums text-slate-500">
                    {agent.completedTasks} icra
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Workflow Stepper */}
      <WorkflowStepper app={selectedApp} />

      {/* 4 Synthetic Demonstration Scenarios */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#1E293B] border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Sintetik Kredit Ssenariləri (Demo Məlumatlar)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Hər bir ssenarini seçin, axını yoxlayın, sıfırlayın və ya Gemini AI ilə yenidən emal edin.
              </p>
            </div>
            <button
              onClick={() => setActiveNav('applications')}
              className="text-xs font-medium text-[#3B82F6] hover:underline whitespace-nowrap"
            >
              Tam cədvəl →
            </button>
          </div>

          <div className="space-y-3">
            {applications.map((app) => {
              const isSelected = app.id === selectedApp.id;
              return (
                <div
                  key={app.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    isSelected
                      ? 'bg-[#0B1120] border-[#3B82F6]/60'
                      : 'bg-[#0B1120]/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono font-semibold text-[#D4AF37]">
                          {app.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{app.scenarioTag || 'Yeni'} ssenari</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-200">
                          {app.requestedAmountAzn.toLocaleString('az-AZ')} AZN
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-white mt-1">
                        {app.companyName}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs">
                        <StatusLabel status={app.documentStatus} />
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <StatusLabel status={app.riskStatus} />
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-400">{app.currentStepLabel}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setSelectedAppId(app.id);
                          setActiveNav('applications');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-200 hover:text-white hover:border-slate-500"
                      >
                        <span>Aç</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <button
                        disabled={emergencyStop || processingAppId === app.id}
                        onClick={() => {
                          setSelectedAppId(app.id);
                          runFullPipeline(app.id, false);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-xs text-blue-300 hover:bg-[#3B82F6]/25 disabled:opacity-40"
                      >
                        <Play className="w-3 h-3" />
                        <span>{processingAppId === app.id ? 'Emal olunur...' : 'AI emal et'}</span>
                      </button>

                      {app.scenarioTag && app.scenarioTag !== 'Yeni' && (
                        <button
                          onClick={() => resetSingleScenario(app.id)}
                          title="Ssenarini sıfırla"
                          className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Audit Events */}
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Son Audit Hadisələri</h2>
            <button
              onClick={() => setActiveNav('audit-monitoring')}
              className="text-xs font-medium text-[#3B82F6] hover:underline"
            >
              Hamısı →
            </button>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[420px] pr-1">
            {auditLogs.slice(0, 7).map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-[#D4AF37]">{log.applicationId}</span>
                  <span className="font-mono tabular-nums text-slate-500">{log.timestamp}</span>
                </div>
                <div className="text-xs font-medium text-white">{log.action}</div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-400 truncate">{log.agentOrActor}</span>
                  <StatusLabel status={log.outcome} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
