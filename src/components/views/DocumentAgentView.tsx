import React, { useState } from 'react';
import {
  AlertTriangle,
  FileSearch,
  Lock,
  ShieldAlert,
  Upload,
  CheckCircle2,
  Play,
} from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { DocumentCategory, LoanDocument } from '../../types/loan';
import { ApplicationContextBar, FileReadabilityIcon, StatusLabel } from '../shared/StatusHelpers';

export const DocumentAgentView: React.FC = () => {
  const {
    selectedApp,
    uploadDocumentsToApplication,
    runDocumentAgent,
    runRiskAgent,
    emergencyStop,
    processingAppId,
    setActiveNav,
  } = useLoanSystem();

  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>('Bank çıxarışı');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const report = selectedApp.documentReport;
  const activeDoc =
    selectedApp.documents.find((d) => d.id === selectedDocId) || selectedApp.documents[0];

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newDocs: LoanDocument[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const base64Data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      newDocs.push({
        id: `doc-up-${Date.now()}-${i}`,
        fileName: file.name,
        mimeType: file.type || 'application/pdf',
        fileSizeKb: Math.max(10, Math.round(file.size / 1024)),
        pageCount: 1,
        uploadedAt: 'İndi',
        uploadedVia: 'Əlavə yükləmə',
        category: uploadCategory,
        readability: 'Yoxlanılmayıb',
        completeness: 'Yoxlanılmayıb',
        confidenceLabel: 'Orta',
        contentPreview: `Sənəd agentinə yüklənmiş fayl: ${file.name} (${Math.round(file.size / 1024)} KB)`,
        base64Data,
      });
    }
    await uploadDocumentsToApplication(selectedApp.id, newDocs, 'Əlavə yükləmə');
    e.target.value = '';
  };

  const canProceedToRisk =
    selectedApp.documentStatus === 'Tam və oxunaqlıdır' ||
    selectedApp.documentStatus === 'İstisna təsdiqlənib';

  return (
    <div className="space-y-6">
      <ApplicationContextBar
        actionArea={
          <>
            <button
              disabled={emergencyStop || processingAppId === selectedApp.id}
              onClick={() => runDocumentAgent(selectedApp.id, false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-blue-600 text-xs font-medium text-white disabled:opacity-40"
            >
              <FileSearch className="w-3.5 h-3.5" />
              <span>
                {processingAppId === selectedApp.id
                  ? 'Təhlil edilir...'
                  : 'Gemini AI ilə Sənədləri Təhlil Et'}
              </span>
            </button>
            <button
              disabled={emergencyStop || processingAppId === selectedApp.id}
              onClick={() => runDocumentAgent(selectedApp.id, true)}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-[#0B1120] text-xs text-slate-300 hover:text-white disabled:opacity-40"
            >
              Sintetik qayda ilə yoxla
            </button>
          </>
        }
      />

      {/* Gate Warnings */}
      {selectedApp.documentStatus === 'Natamam / Oxunmur' && (
        <div className="p-4 rounded-xl bg-amber-950/35 border border-amber-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-xs text-amber-200">
            <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-sm text-amber-300">
                Risk agentinə keçid bloklanıb: Sənədlər natamam və ya oxunmur
              </div>
              <p className="mt-1">
                Çatışmayan sənəd siyahısı Kommunikasiya agentinə qaytarılıb. Müştəri əlavə sənəd yüklədikdən sonra yenidən yoxlama aparılmalıdır.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveNav('communication-agent')}
            className="px-3.5 py-2 rounded-lg bg-amber-500/20 border border-amber-500/50 text-xs font-medium text-amber-200 hover:bg-amber-500/30 whitespace-nowrap shrink-0"
          >
            Müştəri SMS cavabına keç →
          </button>
        </div>
      )}

      {report?.securityAlerts && report.securityAlerts.length > 0 && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-xs text-rose-200">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-sm text-rose-300">
                Təhlükəsizlik Xəbərdarlığı: Şübhəli Təlimat (Prompt Injection) Aşkarlandı
              </div>
              {report.securityAlerts.map((alert, i) => (
                <div key={i} className="space-y-1">
                  <div>
                    Fayl: <span className="font-mono text-white">{alert.documentName}</span> · Səhifə {alert.pageNumber} · {alert.explanation}
                  </div>
                  <div className="p-2 rounded bg-[#0B1120] font-mono text-[11px] text-rose-300 border border-rose-900">
                    {alert.excerpt}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={() => setActiveNav('supervisor-agent')}
            className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-medium text-white whitespace-nowrap shrink-0"
          >
            Nəzarətçi agentə bax →
          </button>
        </div>
      )}

      {/* Upload + Document Inventory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Təqdim Edilmiş Sənədlər və Təsnifat
              </h2>
              <p className="text-xs text-slate-400">
                Bank çıxarışı, Vergi bəyannaməsi, Müqavilə və Qaimə-fakturaların oxunaqlılıq və tamlıq cədvəli.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as DocumentCategory)}
                className="bg-[#0B1120] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="Bank çıxarışı">Bank çıxarışı</option>
                <option value="Vergi bəyannaməsi">Vergi bəyannaməsi</option>
                <option value="Müqavilə">Müqavilə</option>
                <option value="Qaimə-faktura">Qaimə-faktura</option>
                <option value="Digər">Digər</option>
              </select>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1120] border border-slate-700 hover:border-[#3B82F6] text-xs text-slate-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>PDF/JPG/PNG yüklə</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                  <th className="py-2.5 pr-3">Fayl adı</th>
                  <th className="py-2.5 px-3">Kateqoriya</th>
                  <th className="py-2.5 px-3">Səhifə</th>
                  <th className="py-2.5 px-3">Oxunaqlılıq</th>
                  <th className="py-2.5 px-3">Tamlıq</th>
                  <th className="py-2.5 pl-3">Mənbə</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {selectedApp.documents.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => setSelectedDocId(doc.id)}
                    className={`cursor-pointer transition-colors ${
                      activeDoc?.id === doc.id ? 'bg-[#3B82F6]/10' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2 font-medium text-white">
                        <FileReadabilityIcon readable={doc.readability} />
                        <span className="truncate max-w-[210px]">{doc.fileName}</span>
                      </div>
                      {doc.suspiciousInstructionDetected && (
                        <div className="text-[11px] text-rose-400 mt-0.5">
                          Şübhəli təlimat aşkarlanıb
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-300">{doc.category}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-400">
                      {doc.pageCount}
                    </td>
                    <td className="py-3 px-3">
                      <StatusLabel status={doc.readability} />
                    </td>
                    <td className="py-3 px-3">
                      <StatusLabel status={doc.completeness} />
                    </td>
                    <td className="py-3 pl-3 text-slate-400">{doc.uploadedVia}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Document Content / Preview Panel */}
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Sənəd Məzmunu Önizləməsi</h3>
            {activeDoc ? (
              <>
                <div className="text-xs text-slate-400 space-y-1">
                  <div className="text-white font-medium">{activeDoc.fileName}</div>
                  <div>
                    {activeDoc.category} · {activeDoc.fileSizeKb} KB · {activeDoc.pageCount} səhifə
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 text-xs text-slate-300 leading-relaxed max-h-56 overflow-y-auto font-mono">
                  {activeDoc.contentPreview}
                </div>
                {activeDoc.aiSummary && (
                  <div className="text-xs text-slate-300">
                    <span className="text-slate-400">AI xülasəsi: </span>
                    {activeDoc.aiSummary}
                  </div>
                )}
              </>
            ) : (
              <div className="text-xs text-slate-500">Sənəd seçilməyib.</div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800">
            {canProceedToRisk ? (
              <button
                disabled={emergencyStop || processingAppId === selectedApp.id}
                onClick={async () => {
                  const ok = await runRiskAgent(selectedApp.id, false);
                  if (ok) setActiveNav('risk-agent');
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-medium text-white disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Risk agentinə keç və təhlil et →</span>
              </button>
            ) : (
              <div className="text-xs text-slate-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Risk agentinə keçid üçün bütün zəruri sənədlər tam və oxunaqlı olmalıdır.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Extracted Figures with Source Document & Page Number */}
      {report && (
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Çıxarılmış Maliyyə Rəqəmləri və Mənbə İstinadları
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Hər bir rəqəmsal göstəricinin mənbə sənədi və səhifə nömrəsi göstərilir · Rejim: {report.analysisMode}
              </p>
            </div>
            <StatusLabel status={report.overallStatus} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-[#0B1120] border border-slate-800">
              <div className="text-slate-400">Şirkət və VÖEN</div>
              <div className="text-white font-semibold mt-1">{report.companyInfo.companyName}</div>
              <div className="text-slate-400 font-mono mt-0.5">{report.companyInfo.voen}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#0B1120] border border-slate-800">
              <div className="text-slate-400">Bank çıxarışı dövriyyəsi</div>
              <div className="text-white font-mono tabular-nums font-semibold text-base mt-1">
                {report.bankStatementTurnover !== null
                  ? `${report.bankStatementTurnover.toLocaleString('az-AZ')} AZN`
                  : 'Təsdiqlənməyib'}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#0B1120] border border-slate-800">
              <div className="text-slate-400">Vergi bəyannaməsi dövriyyəsi</div>
              <div className="text-white font-mono tabular-nums font-semibold text-base mt-1">
                {report.declaredTurnover !== null
                  ? `${report.declaredTurnover.toLocaleString('az-AZ')} AZN`
                  : 'Məlumat yoxdur'}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#0B1120] border border-slate-800">
              <div className="text-slate-400">Mövcud kredit öhdəlikləri</div>
              <div className="text-white font-mono tabular-nums font-semibold text-base mt-1">
                {report.existingLoansTotal !== null
                  ? `${report.existingLoansTotal.toLocaleString('az-AZ')} AZN`
                  : 'Təsdiqlənməyib'}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                  <th className="py-2.5 pr-4">Göstərici</th>
                  <th className="py-2.5 px-4 text-right">Dəyər</th>
                  <th className="py-2.5 px-4">Mənbə sənəd</th>
                  <th className="py-2.5 px-4">Səhifə №</th>
                  <th className="py-2.5 pl-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {report.extractedFigures.map((fig) => (
                  <tr key={fig.id}>
                    <td className="py-2.5 pr-4 text-slate-200 font-medium">{fig.label}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#D4AF37] font-semibold">
                      {fig.value}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-300">{fig.sourceDocument}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-300">
                      Səhifə {fig.pageNumber}
                    </td>
                    <td className="py-2.5 pl-4">
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mənbə təsdiqlənib</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3.5 rounded-lg bg-[#0B1120] border border-slate-800 text-xs text-slate-300">
            <span className="font-semibold text-white">Sənəd Agentinin Xülasəsi: </span>
            {report.summary}
          </div>
        </div>
      )}
    </div>
  );
};
