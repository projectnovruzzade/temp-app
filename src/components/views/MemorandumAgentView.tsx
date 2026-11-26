import React from 'react';
import { Download, FileText, HelpCircle, Play, UserCheck } from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { ApplicationContextBar } from '../shared/StatusHelpers';
import { exportMemorandumToPdf } from '../../utils/pdfExport';

export const MemorandumAgentView: React.FC = () => {
  const {
    selectedApp,
    runMemorandumAgent,
    runSupervisorAgent,
    emergencyStop,
    processingAppId,
    setActiveNav,
  } = useLoanSystem();

  const memo = selectedApp.memorandum;
  const canGenerate = Boolean(selectedApp.documentReport && selectedApp.riskReport);

  return (
    <div className="space-y-6">
      <ApplicationContextBar
        actionArea={
          <>
            <button
              disabled={!canGenerate || emergencyStop || processingAppId === selectedApp.id}
              onClick={() => runMemorandumAgent(selectedApp.id, false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-blue-600 text-xs font-medium text-white disabled:opacity-40"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>
                {processingAppId === selectedApp.id
                  ? 'Hazırlanır...'
                  : 'Gemini AI Memorandum Hazırla'}
              </span>
            </button>
            <button
              disabled={!canGenerate || emergencyStop || processingAppId === selectedApp.id}
              onClick={() => runMemorandumAgent(selectedApp.id, true)}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-[#0B1120] text-xs text-slate-300 hover:text-white disabled:opacity-40"
            >
              Şablonla yarat
            </button>
            {memo && (
              <button
                onClick={() => exportMemorandumToPdf(selectedApp)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/50 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/25"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF kimi ixrac et</span>
              </button>
            )}
          </>
        }
      />

      {memo ? (
        <>
          {/* Draft disclaimer */}
          <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/60 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-3">
            <span>
              Bu Kredit Memorandumu <strong>insan rəyi üçün ilkin layihədir</strong> — AI qərar vermir. Analitikin düzəlişləri AI mətnindən ayrı saxlanılır.
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveNav('credit-analyst')}
                className="px-3 py-1.5 rounded-lg bg-[#0B1120] border border-slate-700 text-white hover:border-[#3B82F6]"
              >
                Kredit analitiki redaktəsi →
              </button>
              <button
                disabled={emergencyStop || processingAppId === selectedApp.id}
                onClick={async () => {
                  const ok = await runSupervisorAgent(selectedApp.id, false);
                  if (ok) setActiveNav('credit-analyst');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium disabled:opacity-40"
              >
                <Play className="w-3 h-3" />
                <span>Nəzarətçi yoxlamasına göndər</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 1-Page Executive Summary + Structure */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <div className="text-[11px] font-mono text-[#D4AF37]">
                      KREDİT KOMİTƏSİ ÜÇÜN 1 SƏHİFƏLİK İCRAEDİCİ XÜLASƏ
                    </div>
                    <h2 className="text-lg font-semibold text-white mt-0.5">
                      {selectedApp.companyName} · {selectedApp.requestedAmountAzn.toLocaleString('az-AZ')} AZN
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">{memo.analysisMode}</span>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-400">
                    Orijinal AI Layihəsi ({memo.generatedAt})
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                    {memo.onePageExecutiveSummary}
                  </p>
                </div>

                {memo.humanCorrections && (
                  <div className="p-4 rounded-xl bg-[#0B1120] border border-[#3B82F6]/50 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#3B82F6]">
                        <UserCheck className="w-4 h-4" />
                        <span>İnsan Analitikin Düzəlişi ({memo.humanCorrections.editedBy})</span>
                      </span>
                      <span className="font-mono text-slate-400">
                        {memo.humanCorrections.editedAt}
                      </span>
                    </div>
                    <p className="text-xs text-slate-100 leading-relaxed">
                      {memo.humanCorrections.editedExecutiveSummary}
                    </p>
                    {memo.humanCorrections.correctionNotes && (
                      <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                        Düzəliş qeydi: {memo.humanCorrections.correctionNotes}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Financial Highlights with Source Refs */}
              <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Maliyyə Göstəriciləri və Mənbə İstinadları
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                        <th className="py-2 pr-3">Göstərici</th>
                        <th className="py-2 px-3 text-right">Dəyər</th>
                        <th className="py-2 pl-3">Mənbə istinadı</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {memo.financialHighlights.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 pr-3 text-slate-200">{row.metric}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#D4AF37] font-semibold">
                            {row.value}
                          </td>
                          <td className="py-2.5 pl-3 font-mono text-slate-400">
                            {row.sourceReference}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {memo.humanCorrections?.editedFinancialCommentary && (
                  <div className="p-3 rounded-lg bg-[#0B1120] border border-[#3B82F6]/40 text-xs text-blue-200">
                    Analitik maliyyə şərhi: {memo.humanCorrections.editedFinancialCommentary}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Risks + Dedicated "AI-ın əmin olmadığı məqamlar" */}
            <div className="space-y-6">
              <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#D4AF37]" />
                  <span>AI-ın əmin olmadığı məqamlar</span>
                </h3>
                <ul className="space-y-2 text-xs">
                  {memo.aiUncertainties.map((item, idx) => (
                    <li
                      key={idx}
                      className="p-3 rounded-lg bg-amber-950/25 border border-amber-800/50 text-amber-200 leading-relaxed"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                <h3 className="text-sm font-semibold text-white">Risklər və Uyğunsuzluqlar</h3>
                <p className="text-slate-300 leading-relaxed">
                  {memo.riskAndInconsistenciesSection}
                </p>
                {memo.humanCorrections?.editedRiskCommentary && (
                  <div className="p-3 rounded-lg bg-[#0B1120] border border-[#3B82F6]/40 text-blue-200">
                    Analitik risk şərhi: {memo.humanCorrections.editedRiskCommentary}
                  </div>
                )}
              </div>

              <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-2 text-xs">
                <h3 className="text-sm font-semibold text-white">İlkin Tövsiyə (Qərar deyil)</h3>
                <p className="text-slate-300 leading-relaxed">{memo.recommendationDraft}</p>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-8 text-center space-y-2">
          <div className="text-sm font-semibold text-white">
            Memorandum hələ yaradılmayıb
          </div>
          <p className="text-xs text-slate-400">
            {canGenerate
              ? 'Sənəd və Risk agentləri tamamlanıb. Yuxarıdakı düymə ilə Memorandum layihəsini yaradın.'
              : 'Əvvəlcə Sənəd agenti və Risk agenti mərhələləri tamamlanmalıdır.'}
          </p>
        </div>
      )}
    </div>
  );
};
