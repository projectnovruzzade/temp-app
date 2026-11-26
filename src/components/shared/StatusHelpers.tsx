import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  PauseCircle,
  UserCheck,
  FileWarning,
  XCircle,
} from 'lucide-react';
import { WORKFLOW_STEPS } from '../../data/syntheticScenarios';
import {
  AgentStatus,
  DocumentStatus,
  FinalDecision,
  LoanApplication,
  RiskStatus,
} from '../../types/loan';
import { useLoanSystem } from '../../context/LoanSystemContext';

export const StatusLabel: React.FC<{
  status: DocumentStatus | RiskStatus | AgentStatus | FinalDecision | string;
}> = ({ status }) => {
  switch (status) {
    case 'Tam və oxunaqlıdır':
    case 'Aşağı risk':
    case 'Aktiv':
    case 'Təsdiq':
    case 'Uğurlu':
    case 'Çatdırıldı':
    case 'Oxunaqlıdır':
    case 'Tam':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'Natamam / Oxunmur':
    case 'Orta risk':
    case 'Yoxlanılır':
    case 'Xəbərdarlıq':
    case 'İstisna təsdiqlənib':
    case 'İnsan yoxlaması tələb olunur':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'Təhlükəsizlik xəbərdarlığı':
    case 'Yüksək risk':
    case 'Bloklandı':
    case 'Eskalasiya':
    case 'İmtina':
    case 'Oxunmur / Bulanlıq':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 whitespace-nowrap">
          {status === 'Təhlükəsizlik xəbərdarlığı' ? (
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          ) : status === 'İmtina' ? (
            <XCircle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{status}</span>
        </span>
      );
    case 'Dayandırılıb':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 whitespace-nowrap">
          <PauseCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'İnsan qərarı':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37] whitespace-nowrap">
          <UserCheck className="w-3.5 h-3.5 shrink-0" />
          <span>{status}</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{status}</span>
        </span>
      );
  }
};

export const WorkflowStepper: React.FC<{ app: LoanApplication }> = ({ app }) => {
  const currentIdx = WORKFLOW_STEPS.findIndex((s) => s.key === app.currentStep);
  const isBlocked =
    app.documentStatus === 'Təhlükəsizlik xəbərdarlığı' ||
    app.documentStatus === 'Natamam / Oxunmur' ||
    app.riskStatus === 'Dayandırılıb';

  return (
    <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="text-xs font-medium text-slate-300">
          Kredit Emalı İş Axını · <span className="text-[#D4AF37] font-mono tabular-nums">{app.id}</span>
        </div>
        <div className="text-xs text-slate-400">
          Cari mərhələ: <span className="text-slate-100 font-medium">{app.currentStepLabel}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12 gap-1.5">
        {WORKFLOW_STEPS.map((step, idx) => {
          const isCompleted = idx < currentIdx || app.currentStep === 'completed';
          const isCurrent = idx === currentIdx && app.currentStep !== 'completed';
          return (
            <div
              key={step.key}
              className={`px-2 py-2 rounded-lg border text-[11px] leading-tight transition-colors ${
                isCompleted
                  ? 'bg-emerald-950/35 border-emerald-800/60 text-emerald-300'
                  : isCurrent
                    ? isBlocked
                      ? 'bg-rose-950/40 border-rose-700/70 text-rose-300'
                      : 'bg-[#3B82F6]/15 border-[#3B82F6]/60 text-blue-200'
                    : 'bg-[#0B1120]/60 border-slate-800 text-slate-500'
              }`}
            >
              <div className="font-mono text-[10px] opacity-75 mb-0.5">{idx + 1}/12</div>
              <div className="font-medium truncate" title={step.label}>
                {step.shortLabel}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ApplicationContextBar: React.FC<{
  actionArea?: React.ReactNode;
}> = ({ actionArea }) => {
  const { applications, selectedAppId, setSelectedAppId, selectedApp } = useLoanSystem();

  return (
    <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
        <label className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
          Aktiv müraciət:
        </label>
        <select
          value={selectedAppId}
          onChange={(e) => setSelectedAppId(e.target.value)}
          className="bg-[#0B1120] border border-slate-700 text-slate-100 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-[#3B82F6] min-w-[260px]"
        >
          {applications.map((app) => (
            <option key={app.id} value={app.id}>
              {app.id} — {app.companyName} ({app.requestedAmountAzn.toLocaleString('az-AZ')} AZN)
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span>VÖEN: <span className="font-mono text-slate-200">{selectedApp.voen}</span></span>
          <span aria-hidden="true">·</span>
          <StatusLabel status={selectedApp.documentStatus} />
          <span aria-hidden="true">·</span>
          <StatusLabel status={selectedApp.riskStatus} />
        </div>
      </div>

      {actionArea && <div className="flex flex-wrap items-center gap-2 shrink-0">{actionArea}</div>}
    </div>
  );
};

export const FileReadabilityIcon: React.FC<{ readable: string }> = ({ readable }) => {
  if (readable === 'Oxunaqlıdır') {
    return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
  }
  return <FileWarning className="w-4 h-4 text-rose-400 shrink-0" />;
};
