import React, { useEffect, useState } from 'react';
import {
  Send,
  Sparkles,
  Upload,
  CheckCircle2,
  Lock,
  MessageSquare,
  FilePlus2,
  AlertTriangle,
} from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { SYNTHETIC_ADDITIONAL_DOCS_FOR_SCENARIO_2 } from '../../data/syntheticScenarios';
import { DocumentCategory, LoanDocument } from '../../types/loan';
import { ApplicationContextBar, StatusLabel } from '../shared/StatusHelpers';
import {
  buildApprovedSmsTemplate,
  containsAzerbaijaniAlphabet,
  getDetectedAzerbaijaniChars,
  MAX_SMS_LENGTH,
  SmsLanguage,
  SmsTemplateKind,
} from '../../utils/smsTemplates';

export const CommunicationAgentView: React.FC = () => {
  const {
    selectedApp,
    uploadDocumentsToApplication,
    runDocumentAgent,
    sendSimulatedSms,
    emergencyStop,
    processingAppId,
    setActiveNav,
  } = useLoanSystem();

  const [smsLang, setSmsLang] = useState<SmsLanguage>(
    selectedApp.preferredSmsLang === 'RU' ? 'RU' : 'EN'
  );
  const [templateType, setTemplateType] = useState<SmsTemplateKind>(
    selectedApp.losRecord
      ? selectedApp.finalDecision === 'Təsdiq'
        ? 'Kredit təsdiqi SMS'
        : 'Kredit imtina SMS'
      : selectedApp.documentStatus === 'Natamam / Oxunmur'
        ? 'Natamam sənəd tələbi'
        : 'Qəbul bildirişi'
  );
  const [customDraft, setCustomDraft] = useState('');

  useEffect(() => {
    setSmsLang(selectedApp.preferredSmsLang === 'RU' ? 'RU' : 'EN');
    setCustomDraft('');
  }, [selectedApp.id, selectedApp.preferredSmsLang]);

  // Simulated Customer Reply state
  const [replyText, setReplyText] = useState(
    'Salam, çatışmayan 2025 Vergi bəyannaməsini və aydın qaimə-fakturanı əlavə edirəm.'
  );
  const [replyCategory, setReplyCategory] = useState<DocumentCategory>('Vergi bəyannaməsi');
  const [pendingFiles, setPendingFiles] = useState<LoanDocument[]>([]);
  const [autoReprocess, setAutoReprocess] = useState(true);
  const [useOfflineRule, setUseOfflineRule] = useState(false);

  const previewText =
    customDraft ||
    buildApprovedSmsTemplate({
      language: smsLang,
      templateType,
      applicationId: selectedApp.id,
      applicantName: selectedApp.applicantName,
      companyName: selectedApp.companyName,
      requestedAmountAzn: selectedApp.requestedAmountAzn,
      missingDocuments: selectedApp.documentReport?.missingDocuments,
      unreadableDocuments: selectedApp.documentReport?.unreadableDocuments,
      decisionExplanation: selectedApp.losRecord?.explanation,
    });

  const detectedAzChars = getDetectedAzerbaijaniChars(previewText);
  const hasAzerbaijaniAlphabet = containsAzerbaijaniAlphabet(previewText);
  const isOverCharLimit = previewText.length > MAX_SMS_LENGTH;

  const isDecisionSms =
    templateType === 'Kredit təsdiqi SMS' || templateType === 'Kredit imtina SMS';
  const decisionLocked = isDecisionSms && !selectedApp.losRecord;

  const handleCustomerFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const docs: LoanDocument[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const base64Data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      docs.push({
        id: `doc-reply-${Date.now()}-${i}`,
        fileName: file.name,
        mimeType: file.type || 'application/pdf',
        fileSizeKb: Math.max(15, Math.round(file.size / 1024)),
        pageCount: 1,
        uploadedAt: 'İndi',
        uploadedVia: 'Müştəri SMS cavabı',
        category: replyCategory,
        readability: 'Yoxlanılmayıb',
        completeness: 'Yoxlanılmayıb',
        confidenceLabel: 'Orta',
        contentPreview: `Müştəri SMS cavabı ilə yüklənmiş fayl: ${file.name}`,
        base64Data,
      });
    }
    setPendingFiles((prev) => [...prev, ...docs]);
    e.target.value = '';
  };

  const attachSyntheticMissingDocs = () => {
    setPendingFiles(SYNTHETIC_ADDITIONAL_DOCS_FOR_SCENARIO_2);
  };

  const submitCustomerReply = async () => {
    if (pendingFiles.length === 0) return;
    const docsToSubmit = [...pendingFiles];
    setPendingFiles([]);
    await uploadDocumentsToApplication(
      selectedApp.id,
      docsToSubmit,
      'Müştəri SMS cavabı',
      replyText
    );
    if (autoReprocess && !emergencyStop) {
      await runDocumentAgent(selectedApp.id, useOfflineRule);
    }
  };

  return (
    <div className="space-y-6">
      <ApplicationContextBar
        actionArea={
          <button
            onClick={() => setActiveNav('document-agent')}
            className="px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs font-medium text-slate-200 hover:border-[#3B82F6]"
          >
            Sənəd agentinə keç →
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Outgoing SMS Generator (EN/RU + AI disclosure + LOS Gate) */}
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Agent 1 · Simulyasiya Olunmuş SMS Çıxışı
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Təsdiqlənmiş EN/RU şablonları, məcburi AI açıqlaması və LOS qərar kilidi.
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              {selectedApp.applicantPhone}
            </span>
          </div>

          {selectedApp.documentReport &&
            (selectedApp.documentReport.missingDocuments.length > 0 ||
              selectedApp.documentReport.unreadableDocuments.length > 0) && (
              <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-800/60 text-xs text-amber-200 space-y-1">
                <div className="font-semibold">Sənəd agentindən gələn natamamlıq bildirişi:</div>
                {selectedApp.documentReport.missingDocuments.length > 0 && (
                  <div>
                    Çatışmayan sənədlər: {selectedApp.documentReport.missingDocuments.join(', ')}
                  </div>
                )}
                {selectedApp.documentReport.unreadableDocuments.length > 0 && (
                  <div>
                    Oxunmayan fayllar: {selectedApp.documentReport.unreadableDocuments.join(', ')}
                  </div>
                )}
              </div>
            )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">SMS Şablonu</label>
              <select
                value={templateType}
                onChange={(e) => {
                  setTemplateType(e.target.value as SmsTemplateKind);
                  setCustomDraft('');
                }}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="Qəbul bildirişi">Qəbul bildirişi</option>
                <option value="Natamam sənəd tələbi">Natamam sənəd tələbi</option>
                <option value="Əlavə sənəd təsdiqi">Əlavə sənəd təsdiqi</option>
                <option value="Kredit təsdiqi SMS">Kredit təsdiqi SMS (LOS sonrası)</option>
                <option value="Kredit imtina SMS">Kredit imtina SMS (LOS sonrası)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Mesaj dili</label>
              <div className="flex items-center gap-1 p-1 bg-[#0B1120] border border-slate-700 rounded-lg">
                {(['EN', 'RU'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setSmsLang(lang);
                      setCustomDraft('');
                    }}
                    className={`flex-1 py-1 text-xs font-medium rounded-md transition-colors ${
                      smsLang === lang
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {lang === 'EN' ? 'English (EN)' : 'Русский (RU)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-slate-400">
                SMS Mətni (AI iştirakı açıqlanır · Maks. {MAX_SMS_LENGTH} simvol)
              </label>
              <div className="flex items-center gap-3">
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    isOverCharLimit
                      ? 'text-rose-400 font-semibold'
                      : previewText.length >= MAX_SMS_LENGTH - 15
                        ? 'text-amber-400'
                        : 'text-slate-400'
                  }`}
                >
                  {previewText.length} / {MAX_SMS_LENGTH} simvol
                </span>
                <span className="text-[11px] text-emerald-400">AI açıqlaması aktivdir</span>
              </div>
            </div>
            <textarea
              rows={4}
              maxLength={MAX_SMS_LENGTH}
              value={previewText}
              onChange={(e) => setCustomDraft(e.target.value.slice(0, MAX_SMS_LENGTH))}
              className={`w-full bg-[#0B1120] border rounded-lg p-3 text-xs text-slate-100 leading-relaxed focus:outline-none ${
                hasAzerbaijaniAlphabet || isOverCharLimit
                  ? 'border-amber-500/80 focus:border-amber-400'
                  : 'border-slate-700 focus:border-[#3B82F6]'
              }`}
            />
          </div>

          {isOverCharLimit && (
            <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-700/70 text-xs text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>
                SMS mətni maksimum {MAX_SMS_LENGTH} simvol limitini aşır ({previewText.length} simvol). Göndərmək üçün mətni qısaldın.
              </span>
            </div>
          )}

          {hasAzerbaijaniAlphabet && (
            <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-700/70 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                Azərbaycan dili əlifbası simvolları (
                <span className="font-mono font-semibold">{detectedAzChars.join(', ')}</span>) aşkarlandı.
                SMS mətnində Azərbaycan əlifbası olduqda göndəriş düyməsi deaktiv edilir və mesaj göndərilmir.
              </span>
            </div>
          )}

          {decisionLocked && (
            <div className="p-3 rounded-lg bg-rose-950/35 border border-rose-800/60 text-xs text-rose-200 flex items-start gap-2">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>
                Təsdiq və ya İmtina SMS-i Kredit Komitəsinin səlahiyyətli qərarı LOS sistemində qeydə alınmadan göndərilə bilməz.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={
                decisionLocked ||
                hasAzerbaijaniAlphabet ||
                isOverCharLimit ||
                emergencyStop ||
                processingAppId === selectedApp.id
              }
              onClick={() => sendSimulatedSms(selectedApp.id, templateType, smsLang, undefined, true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#3B82F6]/50 bg-[#3B82F6]/10 text-xs font-medium text-blue-300 hover:bg-[#3B82F6]/20 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gemini AI ilə fərdiləşdir və göndər</span>
            </button>

            <button
              type="button"
              disabled={
                decisionLocked ||
                hasAzerbaijaniAlphabet ||
                isOverCharLimit ||
                !previewText.trim()
              }
              onClick={() => sendSimulatedSms(selectedApp.id, templateType, smsLang, previewText, false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-blue-600 text-xs font-medium text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Şablon SMS göndər (Simulyasiya)</span>
            </button>
          </div>
        </div>

        {/* Right: Simulated Customer SMS Reply & Additional Document Upload */}
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-white">
              Müştəri SMS Cavab İnterfeysi (Simulyasiya)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Müştəri əlavə sənədləri buradan göndərir; sistem faylları {selectedApp.id} müraciətinə bağlayıb Sənəd agentinə ötürür.
            </p>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Müştərinin cavab mesajı</label>
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-300 font-medium">Əlavə sənədlər (PDF, JPG, PNG)</span>
            <button
              type="button"
              onClick={attachSyntheticMissingDocs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/25"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Sintetik çatışmayan sənədləri əlavə et (Ssenari 2)</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={replyCategory}
              onChange={(e) => setReplyCategory(e.target.value as DocumentCategory)}
              className="bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
            >
              <option value="Vergi bəyannaməsi">Vergi bəyannaməsi</option>
              <option value="Qaimə-faktura">Qaimə-faktura</option>
              <option value="Bank çıxarışı">Bank çıxarışı</option>
              <option value="Müqavilə">Müqavilə</option>
            </select>
            <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-600 bg-[#0B1120]/60 text-xs text-slate-300 hover:border-[#3B82F6] cursor-pointer">
              <Upload className="w-4 h-4 text-[#3B82F6]" />
              <span>Kompüterdən sənəd seç</span>
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleCustomerFileSelect}
                className="hidden"
              />
            </label>
          </div>

          {pendingFiles.length > 0 && (
            <div className="space-y-1.5">
              {pendingFiles.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-800 text-xs"
                >
                  <span className="text-slate-200 truncate">
                    {f.fileName} <span className="text-slate-500">· {f.category}</span>
                  </span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
            <div className="space-y-1">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoReprocess}
                  onChange={(e) => setAutoReprocess(e.target.checked)}
                  className="rounded border-slate-600 bg-[#0B1120]"
                />
                <span>Yükləndikdən sonra Sənəd agentini avtomatik yenidən işə sal</span>
              </label>
              <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useOfflineRule}
                  onChange={(e) => setUseOfflineRule(e.target.checked)}
                  className="rounded border-slate-600 bg-[#0B1120]"
                />
                <span>AI açarı yoxdursa sintetik demo qaydası ilə yoxla</span>
              </label>
            </div>

            <button
              type="button"
              disabled={pendingFiles.length === 0 || processingAppId === selectedApp.id}
              onClick={submitCustomerReply}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium disabled:opacity-40"
            >
              {processingAppId === selectedApp.id
                ? 'Emal olunur...'
                : 'Sənədləri göndər və Sənəd agentinə ötür'}
            </button>
          </div>
        </div>
      </div>

      {/* Communication History */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#3B82F6]" />
            <span>Kommunikasiya Tarixçəsi · {selectedApp.id}</span>
          </h3>
          <span className="text-xs text-slate-400">
            Cəmi mesaj: <span className="font-mono text-white">{selectedApp.smsHistory.length}</span>
          </span>
        </div>

        <div className="space-y-3">
          {selectedApp.smsHistory.map((sms) => (
            <div
              key={sms.id}
              className="p-4 rounded-xl bg-[#0B1120] border border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      sms.direction === 'Gedən' ? 'text-[#3B82F6]' : 'text-[#D4AF37]'
                    }`}
                  >
                    {sms.direction === 'Gedən' ? 'Gedən SMS' : 'Gələn Müştəri Cavabı'}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-300">{sms.templateType}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400">{sms.language}</span>
                  {sms.aiDisclosed && (
                    <>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-emerald-400">AI iştirakı açıqlanıb</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{sms.body}</p>
                {sms.attachedDocumentNames && sms.attachedDocumentNames.length > 0 && (
                  <div className="text-[11px] text-slate-400">
                    Qoşulmuş sənədlər: {sms.attachedDocumentNames.join(', ')}
                  </div>
                )}
              </div>

              <div className="flex sm:flex-col items-end justify-between gap-1 shrink-0 text-right">
                <StatusLabel status={sms.deliveryStatus} />
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {sms.timestamp}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
