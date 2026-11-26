import React, { useState } from 'react';
import { Activity, Database, ShieldCheck } from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { StatusLabel } from '../shared/StatusHelpers';

export const AuditMonitoringView: React.FC = () => {
  const { auditLogs, applications } = useLoanSystem();

  const [appFilter, setAppFilter] = useState<string>('Hamısı');
  const [outcomeFilter, setOutcomeFilter] = useState<string>('Hamısı');

  const filteredLogs = auditLogs.filter((log) => {
    const matchApp = appFilter === 'Hamısı' || log.applicationId === appFilter;
    const matchOutcome = outcomeFilter === 'Hamısı' || log.outcome === outcomeFilter;
    return matchApp && matchOutcome;
  });

  const losRecords = applications.filter((a) => a.losRecord !== null);

  return (
    <div className="space-y-6">
      {/* Demo & Security Scope Notice */}
      <div className="p-4 rounded-xl bg-[#1E293B] border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#3B82F6] shrink-0" />
          <span>
            <strong>Sintetik Demo Rejimi:</strong> Bütün LOS, AKB Kredit Bürosu, Daxili Qara Siyahı və SMS inteqrasiyaları təhlükəsiz demonstrasiya məlumatları ilə simulyasiya olunur. Real bank sistemlərinə qoşulmur.
          </span>
        </div>
        <span className="font-mono text-slate-400">Cəmi qeyd: {auditLogs.length}</span>
      </div>

      {/* Simulated LOS Records */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Database className="w-4 h-4 text-[#D4AF37]" />
          <span>Simulyasiya Olunmuş LOS Qərar Qeydləri ({losRecords.length})</span>
        </h2>

        {losRecords.length === 0 ? (
          <div className="p-4 rounded-lg bg-[#0B1120] border border-slate-800 text-xs text-slate-400">
            Hələ heç bir müraciət üzrə Kredit Komitəsi qərarı LOS sisteminə yazılmayıb.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                  <th className="py-2 pr-3">LOS Ref ID</th>
                  <th className="py-2 px-3">Müraciət ID</th>
                  <th className="py-2 px-3">Şirkət</th>
                  <th className="py-2 px-3">Qərar</th>
                  <th className="py-2 px-3">Qərar verən</th>
                  <th className="py-2 px-3">Tarix</th>
                  <th className="py-2 pl-3">İzah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {losRecords.map((app) => (
                  <tr key={app.id}>
                    <td className="py-2.5 pr-3 font-mono text-[#D4AF37] font-semibold">
                      {app.losRecord!.losReferenceId}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-white">{app.id}</td>
                    <td className="py-2.5 px-3 text-slate-200">{app.companyName}</td>
                    <td className="py-2.5 px-3">
                      <StatusLabel status={app.losRecord!.decision} />
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">{app.losRecord!.recordedBy}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-400">
                      {app.losRecord!.recordedAt}
                    </td>
                    <td className="py-2.5 pl-3 text-slate-300">{app.losRecord!.explanation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Full Audit Log Table */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#3B82F6]" />
            <span>Tam Audit və Fəaliyyət Jurnalı</span>
          </h2>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={appFilter}
              onChange={(e) => setAppFilter(e.target.value)}
              className="bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200"
            >
              <option value="Hamısı">Bütün müraciətlər</option>
              <option value="SİSTEM">SİSTEM</option>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id}
                </option>
              ))}
            </select>

            <select
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value)}
              className="bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200"
            >
              <option value="Hamısı">Bütün nəticələr</option>
              <option value="Uğurlu">Uğurlu</option>
              <option value="Xəbərdarlıq">Xəbərdarlıq</option>
              <option value="Bloklandı">Bloklandı</option>
              <option value="Eskalasiya">Eskalasiya</option>
              <option value="İnsan qərarı">İnsan qərarı</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                <th className="py-2.5 pr-3 whitespace-nowrap">Vaxt möhürü</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Müraciət ID</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Agent / İştirakçı</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Əməliyyat</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Nəticə</th>
                <th className="py-2.5 pl-3">Təfərrüatlar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/30">
                  <td className="py-3 pr-3 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="py-3 px-3 font-mono font-semibold text-[#D4AF37] whitespace-nowrap">
                    {log.applicationId}
                  </td>
                  <td className="py-3 px-3 text-slate-200 whitespace-nowrap">
                    {log.agentOrActor}
                  </td>
                  <td className="py-3 px-3 font-medium text-white whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <StatusLabel status={log.outcome} />
                  </td>
                  <td className="py-3 pl-3 text-slate-300 leading-relaxed max-w-md">
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
