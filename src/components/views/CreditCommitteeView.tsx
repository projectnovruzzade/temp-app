import React, { useState } from 'react';
import { CheckCircle2, Gavel, HelpCircle, Lock, ShieldAlert, XCircle } from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { ApplicationContextBar, StatusLabel } from '../shared/StatusHelpers';

export const CreditCommitteeView: React.FC = () => {
  const { selectedApp, recordCommitteeDecision, setActiveNav } = useLoanSystem();

  const [committeeMember, setCommitteeMember] = useState('Rəşad Əliyev (Kredit Komitəsinin Sədri)');
  const [decisionChoice, setDecisionChoice] = useState<'Təsdiq' | 'İmtina'>('Təsdiq');
  const [explanation, setExplanation] = useState('');

  const memo = selectedApp.memorandum;
  const risk = selectedApp.riskReport;
  const alreadyDecided = Boolean(selectedApp.losRecord);

  const handleDecisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!explanation.trim()) return;
    recordCommitteeDecision(selectedApp.id, committeeMember, decisionChoice, explanation.trim());
  };

  return (
    <div className="space-y-6">
      <ApplicationContextBar
        actionArea={
          <div className="text-xs text-slate-400">
            İnsan Qərarı Statusu: <StatusLabel status={selectedApp.finalDecision} />
          </div>
        }
      />

      {/* Explicit Human-Only Authority Notice */}
      <div className="p-4 rounded-xl bg-[#1E293B] border border-[#D4AF37]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-slate-200">
          <Gavel className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span>
            AI agentləri heç vaxt kredit qərarı vermir. <strong>Təsdiq</strong> və ya <strong>İmtina</strong> yalnız səlahiyyətli Kredit Komitəsi üzvü tərəfindən verilir və LOS-a yazılır.
          </span>
        </div>
        {alreadyDecided && (
          <button
            onClick={() => setActiveNav('communication-agent')}
            className="px-3 py-1.5 rounded-lg bg-[#0B1120] border border-slate-700 text-[#3B82F6] hover:underline"
          >
            Göndərilmiş SMS tarixçəsinə bax →
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: 1-Page Executive Summary + Risks + Uncertainties */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-mono text-[#D4AF37]">
                  1 SƏHİFƏLİK KOMİTƏ XÜLASƏSİ
                </div>
                <h2 className="text-lg font-semibold text-white mt-0.5">
                  {selectedApp.companyName} · {selectedApp.requestedAmountAzn.toLocaleString('az-AZ')} AZN ({selectedApp.termMonths} ay)
                </h2>
              </div>
              <StatusLabel status={selectedApp.riskStatus} />
            </div>

            {memo ? (
              <>
                <div className="text-sm text-slate-200 leading-relaxed">
                  {memo.humanCorrections?.editedExecutiveSummary || memo.onePageExecutiveSummary}
                </div>
                {memo.humanCorrections && (
                  <div className="p-3 rounded-lg bg-[#0B1120] border border-[#3B82F6]/40 text-xs text-blue-200">
                    Kredit Analitiki ({memo.humanCorrections.editedBy}) düzəlişi tətbiq edilib ·{' '}
                    {memo.humanCorrections.correctionNotes}
                  </div>
                )}
              </>
            ) : (
              <div className="p-4 rounded-lg bg-[#0B1120] text-xs text-slate-400">
                Bu müraciət üzrə Memorandum layihəsi hələ hazırlanmayıb (məsələn, təhlükəsizlik bloku və ya natamam sənəd səbəbilə).
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Key Risks */}
            <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span>Əsas Risklər ({risk?.redFlags.length ?? 0})</span>
              </h3>
              {risk && risk.redFlags.length > 0 ? (
                <div className="space-y-2">
                  {risk.redFlags.map((rf) => (
                    <div key={rf.id} className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
                      <div className="font-semibold text-rose-300">{rf.title}</div>
                      <p className="text-slate-400 mt-1">{rf.explanation}</p>
                    </div>
                  ))}
                </div>
              ) : selectedApp.supervisorCheck?.securityIssuesDetected.length ? (
                <div className="p-3 rounded-lg bg-rose-950/35 border border-rose-700 text-rose-200">
                  {selectedApp.supervisorCheck.securityIssuesDetected.join(' ')}
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#0B1120] text-emerald-400">
                  Kritik risk qeydə alınmayıb.
                </div>
              )}
            </div>

            {/* AI Uncertainties */}
            <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#D4AF37]" />
                <span>AI-ın əmin olmadığı məqamlar</span>
              </h3>
              {memo?.aiUncertainties.length ? (
                <ul className="space-y-2">
                  {memo.aiUncertainties.map((u, i) => (
                    <li
                      key={i}
                      className="p-3 rounded-lg bg-amber-950/25 border border-amber-800/50 text-amber-200"
                    >
                      {u}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-3 rounded-lg bg-[#0B1120] text-slate-400">
                  Qeyri-müəyyənlik qeyd edilməyib.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Decision Recording & Simulated LOS Record */}
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-white border-b border-slate-800 pb-3">
            Yekun Kredit Komitəsi Qərarı
          </h2>

          {alreadyDecided && selectedApp.losRecord ? (
            <div className="space-y-4 text-xs">
              <div
                className={`p-4 rounded-xl border space-y-2 ${
                  selectedApp.losRecord.decision === 'Təsdiq'
                    ? 'bg-emerald-950/35 border-emerald-700 text-emerald-200'
                    : 'bg-rose-950/35 border-rose-700 text-rose-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">
                    Qərar: {selectedApp.losRecord.decision}
                  </span>
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  LOS Qeyd ID:{' '}
                  <span className="font-mono font-semibold text-white">
                    {selectedApp.losRecord.losReferenceId}
                  </span>
                </div>
                <div>Qərar verən: {selectedApp.losRecord.recordedBy}</div>
                <div>Tarix: <span className="font-mono">{selectedApp.losRecord.recordedAt}</span></div>
                <div className="pt-2 border-t border-white/10">
                  <strong>İzah:</strong> {selectedApp.losRecord.explanation}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 text-slate-300">
                Qərar LOS-da qeydə alındıqdan sonra Kommunikasiya Agenti müştəriyə rəsmi yekun SMS-i ({selectedApp.preferredSmsLang}) avtomatik göndərmişdir.
              </div>
            </div>
          ) : (
            <form onSubmit={handleDecisionSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Komitə Üzvü / Sədr
                </label>
                <input
                  type="text"
                  required
                  value={committeeMember}
                  onChange={(e) => setCommitteeMember(e.target.value)}
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1.5">
                  Qərar Seçimi (Məcburi İnsan Seçimi)
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDecisionChoice('Təsdiq')}
                    className={`flex items-center justify-center gap-2 py-3 rounded-lg border font-semibold transition-colors ${
                      decisionChoice === 'Təsdiq'
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : 'bg-[#0B1120] border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Təsdiq</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecisionChoice('İmtina')}
                    className={`flex items-center justify-center gap-2 py-3 rounded-lg border font-semibold transition-colors ${
                      decisionChoice === 'İmtina'
                        ? 'bg-rose-600/20 border-rose-500 text-rose-300'
                        : 'bg-[#0B1120] border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <XCircle className="w-4 h-4" />
                    <span>İmtina</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Qərar İzahı (Məcburi)
                </label>
                <textarea
                  rows={4}
                  required
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Kredit Komitəsinin qərar əsaslandırmasını daxil edin..."
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <button
                type="submit"
                disabled={!explanation.trim()}
                className="w-full py-2.5 px-4 rounded-lg bg-[#D4AF37] hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-40 transition-colors"
              >
                Yekun Qərarı LOS-da Qeydə Al və SMS Göndər
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
