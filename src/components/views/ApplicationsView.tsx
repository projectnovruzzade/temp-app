import React, { useState } from 'react';
import { Eye, Play, RotateCcw, Search } from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { StatusLabel, WorkflowStepper } from '../shared/StatusHelpers';

export const ApplicationsView: React.FC = () => {
  const {
    applications,
    selectedApp,
    setSelectedAppId,
    setActiveNav,
    auditLogs,
    runFullPipeline,
    resetSingleScenario,
    emergencyStop,
    processingAppId,
  } = useLoanSystem();

  const [query, setQuery] = useState('');
  const [filterDecision, setFilterDecision] = useState<'Hamısı' | 'Gözləyir' | 'Təsdiq' | 'İmtina'>('Hamısı');

  const filtered = applications.filter((app) => {
    const matchesSearch =
      app.id.toLowerCase().includes(query.toLowerCase()) ||
      app.companyName.toLowerCase().includes(query.toLowerCase()) ||
      app.applicantName.toLowerCase().includes(query.toLowerCase()) ||
      app.voen.includes(query);
    const matchesDecision = filterDecision === 'Hamısı' || app.finalDecision === filterDecision;
    return matchesSearch && matchesDecision;
  });

  const selectedLogs = auditLogs.filter((l) => l.applicationId === selectedApp.id);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Müraciət ID, şirkət, VÖEN və ya müraciətçi axtar..."
            className="w-full bg-[#0B1120] border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#3B82F6]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0B1120] border border-slate-800 rounded-lg">
          {(['Hamısı', 'Gözləyir', 'Təsdiq', 'İmtina'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterDecision(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filterDecision === tab
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Main 10-column Data Table */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#111827] border-b border-slate-800 text-[11px] font-semibold text-slate-400">
                <th className="py-3 px-4 whitespace-nowrap">Müraciət ID</th>
                <th className="py-3 px-4 whitespace-nowrap">Müştəri / Şirkət</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Kredit məbləği</th>
                <th className="py-3 px-4 whitespace-nowrap">Müraciət tarixi</th>
                <th className="py-3 px-4 whitespace-nowrap">Cari mərhələ</th>
                <th className="py-3 px-4 whitespace-nowrap">Sənəd statusu</th>
                <th className="py-3 px-4 whitespace-nowrap">Risk statusu</th>
                <th className="py-3 px-4 whitespace-nowrap">Cavabdeh agent</th>
                <th className="py-3 px-4 whitespace-nowrap">Yekun qərar</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Əməliyyatlar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    Axtarış şərtlərinə uyğun kredit müraciəti tapılmadı.
                  </td>
                </tr>
              ) : (
                filtered.map((app) => {
                  const isSelected = app.id === selectedApp.id;
                  return (
                    <tr
                      key={app.id}
                      onClick={() => setSelectedAppId(app.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#3B82F6]/10' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#D4AF37] whitespace-nowrap">
                        {app.id}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-white">{app.companyName}</div>
                        <div className="text-[11px] text-slate-400">
                          {app.applicantName} · VÖEN {app.voen}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-white whitespace-nowrap">
                        {app.requestedAmountAzn.toLocaleString('az-AZ')} AZN
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                        {app.submittedAt}
                      </td>
                      <td className="py-3 px-4 text-slate-200 whitespace-nowrap">
                        {app.currentStepLabel}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusLabel status={app.documentStatus} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusLabel status={app.riskStatus} />
                      </td>
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                        {app.responsibleAgent}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusLabel status={app.finalDecision} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedAppId(app.id)}
                            className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500"
                            title="Ətraflı bax"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            disabled={emergencyStop || processingAppId === app.id}
                            onClick={() => runFullPipeline(app.id, false)}
                            className="p-1.5 rounded-lg bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-blue-300 hover:bg-[#3B82F6]/30 disabled:opacity-40"
                            title="AI emalını başlat"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                          {app.scenarioTag && app.scenarioTag !== 'Yeni' && (
                            <button
                              onClick={() => resetSingleScenario(app.id)}
                              className="p-1.5 rounded-lg border border-slate-700 text-slate-400 hover:text-white"
                              title="Ssenarini sıfırla"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Application Detailed Inspector */}
      <WorkflowStepper app={selectedApp} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs text-[#D4AF37] font-mono">{selectedApp.id} · VÖEN {selectedApp.voen}</div>
              <h2 className="text-lg font-semibold text-white mt-0.5">{selectedApp.companyName}</h2>
              <p className="text-xs text-slate-400 mt-1">
                Məqsəd: {selectedApp.purpose} · Girov: {selectedApp.proposedCollateral}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveNav('document-agent')}
                className="px-3 py-1.5 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-slate-200 hover:border-[#3B82F6]"
              >
                Sənəd agenti
              </button>
              <button
                onClick={() => setActiveNav('risk-agent')}
                className="px-3 py-1.5 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-slate-200 hover:border-[#3B82F6]"
              >
                Risk agenti
              </button>
              <button
                onClick={() => setActiveNav('memorandum-agent')}
                className="px-3 py-1.5 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-slate-200 hover:border-[#3B82F6]"
              >
                Memorandum
              </button>
              <button
                onClick={() => setActiveNav('credit-committee')}
                className="px-3 py-1.5 rounded-lg bg-[#3B82F6] text-xs font-medium text-white hover:bg-blue-600"
              >
                Komitəyə keç
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-slate-400">Müraciətçi</div>
              <div className="text-white font-medium mt-0.5">{selectedApp.applicantName}</div>
            </div>
            <div>
              <div className="text-slate-400">Əlaqə (SMS)</div>
              <div className="text-white font-mono mt-0.5">{selectedApp.applicantPhone}</div>
            </div>
            <div>
              <div className="text-slate-400">Məbləğ / Müddət</div>
              <div className="text-white font-mono tabular-nums mt-0.5">
                {selectedApp.requestedAmountAzn.toLocaleString('az-AZ')} AZN · {selectedApp.termMonths} ay
              </div>
            </div>
            <div>
              <div className="text-slate-400">Təsisçilər / Zaminlər</div>
              <div className="text-white mt-0.5 truncate" title={[...selectedApp.founders, ...selectedApp.guarantors].join(', ')}>
                {selectedApp.founders.length} təsisçi · {selectedApp.guarantors.length} zamin
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-300 mb-2">
              Yüklənmiş Sənədlər ({selectedApp.documents.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {selectedApp.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-100 truncate">{doc.fileName}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {doc.category} · {doc.pageCount} səh. · {doc.uploadedVia}
                    </div>
                  </div>
                  <StatusLabel status={doc.readability} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Full History for Selected Application */}
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">
            Müraciət Emalı Tarixçəsi ({selectedLogs.length})
          </h3>
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {selectedLogs.map((log) => (
              <div key={log.id} className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-medium text-slate-200">{log.agentOrActor}</span>
                  <span className="font-mono tabular-nums">{log.timestamp}</span>
                </div>
                <div className="text-white font-medium">{log.action}</div>
                <div className="text-slate-400 leading-relaxed">{log.details}</div>
                <div className="pt-1">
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
