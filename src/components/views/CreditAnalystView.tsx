import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Save,
  Send,
  ShieldAlert,
  AlertTriangle,
} from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { ApplicationContextBar, StatusLabel } from '../shared/StatusHelpers';

export const CreditAnalystView: React.FC = () => {
  const {
    selectedApp,
    approveDocumentException,
    resolveSupervisorEscalation,
    saveAnalystCorrections,
    setActiveNav,
  } = useLoanSystem();

  const [analystName, setAnalystName] = useState('Fərid Qasımov (Baş Kredit Analitiki)');
  const [exceptionReason, setExceptionReason] = useState(
    'Müştəri ilə şifahi təsdiqləndi; vergi bəyannaməsi 2 iş günü ərzində əlavə ediləcək (şərtli).'
  );
  const [escalationAction, setEscalationAction] = useState(
    'Şübhəli müqavilə əlavəsi kənarlaşdırıldı və ya təhlükəsizlik aktı tərtib edildi.'
  );

  const memo = selectedApp.memorandum;
  const [editedExecSummary, setEditedExecSummary] = useState('');
  const [editedFinancialCommentary, setEditedFinancialCommentary] = useState('');
  const [editedRiskCommentary, setEditedRiskCommentary] = useState('');
  const [correctionNotes, setCorrectionNotes] = useState('');

  useEffect(() => {
    setEditedExecSummary(
      memo?.humanCorrections?.editedExecutiveSummary || memo?.onePageExecutiveSummary || ''
    );
    setEditedFinancialCommentary(memo?.humanCorrections?.editedFinancialCommentary || '');
    setEditedRiskCommentary(
      memo?.humanCorrections?.editedRiskCommentary || memo?.riskAndInconsistenciesSection || ''
    );
    setCorrectionNotes(memo?.humanCorrections?.correctionNotes || '');
  }, [selectedApp.id, memo]);

  const hasDocExceptionPending = selectedApp.documentStatus === 'Natamam / Oxunmur';
  const hasEscalationPending = Boolean(selectedApp.supervisorCheck?.escalatedToAnalyst);

  return (
    <div className="space-y-6">
      <ApplicationContextBar
        actionArea={
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={analystName}
              onChange={(e) => setAnalystName(e.target.value)}
              className="bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white min-w-[230px]"
              aria-label="Kredit analitiki adı"
            />
          </div>
        }
      />

      {/* Supervisor Escalation Resolution Panel */}
      {hasEscalationPending && (
        <div className="bg-rose-950/35 border border-rose-700 rounded-xl p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-300">
            <ShieldAlert className="w-4 h-4" />
            <span>Nəzarətçi Agent Eskalasiyası — İnsan Analitikin Qərarı Tələb Olunur</span>
          </div>
          <p className="text-rose-200">{selectedApp.supervisorCheck?.escalationNote}</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={escalationAction}
              onChange={(e) => setEscalationAction(e.target.value)}
              className="flex-1 bg-[#0B1120] border border-rose-800 rounded-lg px-3 py-2 text-xs text-white"
            />
            <button
              onClick={() =>
                resolveSupervisorEscalation(selectedApp.id, analystName, escalationAction, false)
              }
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium whitespace-nowrap"
            >
              İmtina üçün Komitəyə yönləndir
            </button>
            <button
              onClick={() =>
                resolveSupervisorEscalation(selectedApp.id, analystName, escalationAction, true)
              }
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium whitespace-nowrap"
            >
              İstisna ilə Risk mərhələsinə aç
            </button>
          </div>
        </div>
      )}

      {/* Document Completeness Exception Panel */}
      {hasDocExceptionPending && (
        <div className="bg-amber-950/30 border border-amber-700/70 rounded-xl p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <AlertTriangle className="w-4 h-4" />
            <span>Sənəd Tamlığı İstisnası (Səlahiyyətli Analitik)</span>
          </div>
          <p className="text-amber-200">
            Sənəd agenti natamamlıq səbəbilə axını dayandırıb. Səlahiyyətli analitik əsaslandırılmış istisna qeydi ilə Risk agentinə keçid verə bilər.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={exceptionReason}
              onChange={(e) => setExceptionReason(e.target.value)}
              className="flex-1 bg-[#0B1120] border border-amber-800 rounded-lg px-3 py-2 text-xs text-white"
            />
            <button
              onClick={() => approveDocumentException(selectedApp.id, analystName, exceptionReason)}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium whitespace-nowrap"
            >
              İstisna təsdiqlə və Riskə aç
            </button>
          </div>
        </div>
      )}

      {/* Main Analyst Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Supporting Source References & AI Findings */}
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[#3B82F6]" />
            <span>Dəstəkləyici Sənədlər və Mənbələr</span>
          </h2>

          <div className="space-y-2">
            <div className="text-slate-400">Orijinal AI Rəqəmləri:</div>
            {selectedApp.documentReport?.extractedFigures.map((fig) => (
              <div
                key={fig.id}
                className="p-2.5 rounded-lg bg-[#0B1120] border border-slate-800 space-y-0.5"
              >
                <div className="flex justify-between gap-2">
                  <span className="text-slate-300">{fig.label}</span>
                  <span className="font-mono text-[#D4AF37] font-semibold">{fig.value}</span>
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  {fig.sourceDocument} · Səh. {fig.pageNumber}
                </div>
              </div>
            ))}
          </div>

          {selectedApp.riskReport && (
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Risk Agenti Nəticəsi:</span>
                <StatusLabel status={selectedApp.riskReport.overallRisk} />
              </div>
              <p className="text-slate-300 leading-relaxed">
                {selectedApp.riskReport.executiveRiskNote}
              </p>
            </div>
          )}

          {memo?.aiUncertainties && memo.aiUncertainties.length > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="font-semibold text-[#D4AF37]">AI-ın əmin olmadığı məqamlar:</div>
              {memo.aiUncertainties.map((u, idx) => (
                <div key={idx} className="p-2 rounded bg-[#0B1120] text-amber-200">
                  • {u}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Separate Human Edit Form */}
        <div className="lg:col-span-2 bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Memorandum Layihəsinin Yoxlanması və İnsan Düzəlişləri
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Orijinal AI mətni toxunulmaz saxlanılır; sizin düzəlişləriniz ayrıca qeydə alınır.
              </p>
            </div>
            {memo?.humanCorrections?.submittedToCommittee && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Komitəyə göndərilib</span>
              </span>
            )}
          </div>

          {memo ? (
            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
                <div className="text-[11px] font-semibold text-slate-400 mb-1">
                  Orijinal AI İcraedici Xülasə (Dəyişdirilməz Mənbə)
                </div>
                <p className="text-slate-300 leading-relaxed">{memo.onePageExecutiveSummary}</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Analitikin Redaktə Etdiyi İcraedici Xülasə
                </label>
                <textarea
                  rows={4}
                  value={editedExecSummary}
                  onChange={(e) => setEditedExecSummary(e.target.value)}
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Maliyyə Göstəriciləri üzrə Analitik Şərhi
                  </label>
                  <textarea
                    rows={3}
                    value={editedFinancialCommentary}
                    onChange={(e) => setEditedFinancialCommentary(e.target.value)}
                    placeholder="Məs: Girov qiymətləndirməsi və DSCR təhlili..."
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Risklər üzrə Analitik Düzəlişi
                  </label>
                  <textarea
                    rows={3}
                    value={editedRiskCommentary}
                    onChange={(e) => setEditedRiskCommentary(e.target.value)}
                    className="w-full bg-[#0B1120] border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Düzəliş Səbəbi və Analitik Qeydləri
                </label>
                <input
                  type="text"
                  value={correctionNotes}
                  onChange={(e) => setCorrectionNotes(e.target.value)}
                  placeholder="Nə üçün düzəliş edildiyini qeyd edin..."
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-800">
                <button
                  onClick={() =>
                    saveAnalystCorrections(
                      selectedApp.id,
                      analystName,
                      {
                        editedExecutiveSummary: editedExecSummary,
                        editedFinancialCommentary,
                        editedRiskCommentary,
                        correctionNotes,
                      },
                      false
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500 font-medium"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Düzəlişləri yadda saxla</span>
                </button>

                <button
                  onClick={() => {
                    saveAnalystCorrections(
                      selectedApp.id,
                      analystName,
                      {
                        editedExecutiveSummary: editedExecSummary,
                        editedFinancialCommentary,
                        editedRiskCommentary,
                        correctionNotes,
                      },
                      true
                    );
                    setActiveNav('credit-committee');
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#3B82F6] hover:bg-blue-600 text-white font-medium"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kredit Komitəsinə göndər →</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-xs text-slate-400">
              Bu müraciət üçün hələ Memorandum layihəsi yaradılmayıb.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
