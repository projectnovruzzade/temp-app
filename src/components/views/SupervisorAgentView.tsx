import React, { useState } from 'react';
import {
  OctagonAlert,
  PlayCircle,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Cpu,
} from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { ApplicationContextBar, StatusLabel } from '../shared/StatusHelpers';

export const SupervisorAgentView: React.FC = () => {
  const {
    selectedApp,
    agentMonitoring,
    auditLogs,
    emergencyStop,
    emergencyStopReason,
    emergencyStopAt,
    activateEmergencyStop,
    resumeFromEmergencyStop,
    runSupervisorAgent,
    processingAppId,
    setActiveNav,
  } = useLoanSystem();

  const [stopReasonInput, setStopReasonInput] = useState(
    'Şübhəli sənəd və ya uyğunsuzluq səbəbilə müvəqqəti dayandırma'
  );
  const [confirmResumeName, setConfirmResumeName] = useState('Aygün Əhmədova (Baş Nəzarətçi)');

  const sup = selectedApp.supervisorCheck;
  const totalTasks = agentMonitoring.reduce((s, a) => s + a.completedTasks, 0);
  const totalErrors = agentMonitoring.reduce((s, a) => s + a.errorsCount, 0);
  const totalEscalations = agentMonitoring.reduce((s, a) => s + a.escalationsCount, 0);

  return (
    <div className="space-y-6">
      {/* Functional Emergency Stop ("Qırmızı düymə") Control Panel */}
      <div
        className={`rounded-xl border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          emergencyStop
            ? 'bg-rose-950/50 border-rose-600'
            : 'bg-[#1E293B] border-slate-800'
        }`}
      >
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2">
            <OctagonAlert
              className={`w-5 h-5 ${emergencyStop ? 'text-rose-400' : 'text-rose-500'}`}
            />
            <h2 className="text-base font-semibold text-white">
              Fövqəladə Dayandırma İdarəetməsi ("Qırmızı düymə")
            </h2>
          </div>
          {emergencyStop ? (
            <div className="text-xs text-rose-200 space-y-1">
              <div>
                <strong>SİSTEM DAYANDIRILIB ({emergencyStopAt}):</strong> {emergencyStopReason}
              </div>
              <div>
                Hazırda bütün yeni Gemini AI sənəd, risk, memorandum və SMS generasiya əməliyyatları bloklanıb.
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Kritik siyasət pozuntusu, davamlı AI xətası və ya təhlükəsizlik riski zamanı bütün agentlərin yeni əməliyyatlarını dərhal dayandırın.
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          {!emergencyStop ? (
            <>
              <input
                type="text"
                value={stopReasonInput}
                onChange={(e) => setStopReasonInput(e.target.value)}
                placeholder="Dayandırma səbəbi..."
                className="bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white min-w-[240px]"
              />
              <button
                onClick={() => activateEmergencyStop(stopReasonInput)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold tracking-wide whitespace-nowrap"
              >
                <OctagonAlert className="w-4 h-4" />
                <span>QIRMIZI DÜYMƏ · DAYANDIR</span>
              </button>
            </>
          ) : (
            <>
              <input
                type="text"
                value={confirmResumeName}
                onChange={(e) => setConfirmResumeName(e.target.value)}
                placeholder="Səlahiyyətli əməkdaş..."
                className="bg-[#0B1120] border border-rose-700 rounded-lg px-3 py-2 text-xs text-white min-w-[220px]"
              />
              <button
                onClick={() => resumeFromEmergencyStop(confirmResumeName || 'Səlahiyyətli Operator')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Sistemi bərpa et</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Monitoring Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Tamamlanmış agent tapşırıqları</div>
          <div className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            {totalTasks}
          </div>
        </div>
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Qeydə alınmış xətalar</div>
          <div className="text-2xl font-semibold text-amber-400 font-mono tabular-nums mt-1">
            {totalErrors}
          </div>
        </div>
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">İnsan yoxlamasına eskalasiyalar</div>
          <div className="text-2xl font-semibold text-rose-400 font-mono tabular-nums mt-1">
            {totalEscalations}
          </div>
        </div>
      </div>

      {/* 5-Agent Status, Model & Prompt Version Grid */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#3B82F6]" />
            <span>Agentlərin Canlı Statusu, Model və Prompt Versiyaları</span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                <th className="py-2.5 pr-3">Agent</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Model / Prompt versiyası</th>
                <th className="py-2.5 px-3 text-right">Tapşırıq</th>
                <th className="py-2.5 px-3 text-right">Xəta / Eskalasiya</th>
                <th className="py-2.5 pl-3">Son nəticə</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {agentMonitoring.map((agent) => (
                <tr key={agent.agentId}>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-white">{agent.name}</div>
                    <div className="text-[11px] text-slate-400">{agent.roleTitle}</div>
                  </td>
                  <td className="py-3 px-3">
                    <StatusLabel status={agent.status} />
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-300">
                    <div>{agent.modelName}</div>
                    <div className="text-slate-500">{agent.promptVersion}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                    {agent.completedTasks}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    <span className="text-amber-400">{agent.errorsCount}</span>
                    <span className="text-slate-600"> / </span>
                    <span className="text-rose-400">{agent.escalationsCount}</span>
                  </td>
                  <td className="py-3 pl-3 text-slate-300 max-w-xs">{agent.lastResultSummary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Application Audit */}
      <ApplicationContextBar
        actionArea={
          <>
            <button
              disabled={emergencyStop || processingAppId === selectedApp.id}
              onClick={() => runSupervisorAgent(selectedApp.id, false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-blue-600 text-xs font-medium text-white disabled:opacity-40"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Gemini AI Uyğunluq Auditi Et</span>
            </button>
            <button
              disabled={emergencyStop || processingAppId === selectedApp.id}
              onClick={() => runSupervisorAgent(selectedApp.id, true)}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-[#0B1120] text-xs text-slate-300 hover:text-white disabled:opacity-40"
            >
              Qayda auditi et
            </button>
          </>
        }
      />

      {sup && (
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="font-semibold text-sm text-white">
              Müraciət üzrə Nəzarətçi Hesabatı · {selectedApp.id}
            </div>
            <StatusLabel status={sup.status} />
          </div>

          <p className="text-slate-200 leading-relaxed">{sup.summary}</p>

          {sup.securityIssuesDetected.length > 0 && (
            <div className="p-3.5 rounded-lg bg-rose-950/35 border border-rose-700/70 space-y-1.5">
              <div className="font-semibold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Aşkarlanmış Təhlükəsizlik / Siyasət Pozuntuları:</span>
              </div>
              {sup.securityIssuesDetected.map((s, i) => (
                <div key={i} className="text-rose-200">• {s}</div>
              ))}
            </div>
          )}

          {sup.escalatedToAnalyst && (
            <div className="p-3.5 rounded-lg bg-amber-950/30 border border-amber-700/60 flex flex-wrap items-center justify-between gap-3">
              <div className="text-amber-200">
                <strong>Kredit Analitikinə Eskalasiya:</strong> {sup.escalationNote}
              </div>
              <button
                onClick={() => setActiveNav('credit-analyst')}
                className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-slate-950 font-semibold hover:bg-amber-400"
              >
                Kredit Analitikində həll et →
              </button>
            </div>
          )}

          {sup.analystResolution && (
            <div className="p-3 rounded-lg bg-emerald-950/25 border border-emerald-800/60 text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Həll edildi ({sup.analystResolution.resolvedBy} · {sup.analystResolution.resolvedAt}):{' '}
                {sup.analystResolution.actionTaken}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Agent Activity Logs */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">Son Agent Fəaliyyət Jurnalı</h3>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {auditLogs.slice(0, 8).map((l) => (
            <div
              key={l.id}
              className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <span className="font-mono text-[#D4AF37] mr-2">{l.applicationId}</span>
                <span className="font-medium text-white">{l.agentOrActor}</span>
                <span className="text-slate-500 mx-1.5">·</span>
                <span className="text-slate-300">{l.action}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <StatusLabel status={l.outcome} />
                <span className="font-mono tabular-nums text-slate-500">{l.timestamp}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
