import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createInitialAgentMonitoring,
  createInitialAuditLogs,
  createInitialScenarios,
  REQUIRED_DOCUMENT_CATEGORIES,
  SYNTHETIC_AKB_DATABASE,
  SYNTHETIC_BLACKLIST_DATABASE,
} from '../data/syntheticScenarios';
import {
  AgentMonitoringState,
  AuditLogEntry,
  DocumentAnalysisReport,
  DocumentCategory,
  LoanApplication,
  LoanDocument,
  NavSection,
  RiskAnalysisReport,
  RiskFlag,
  SmsMessage,
} from '../types/loan';
import {
  buildApprovedSmsTemplate,
  containsAzerbaijaniAlphabet,
  MAX_SMS_LENGTH,
  SmsLanguage,
  SmsTemplateKind,
} from '../utils/smsTemplates';

export interface NewApplicationInput {
  companyName: string;
  voen: string;
  applicantName: string;
  applicantPhone: string;
  preferredSmsLang: SmsLanguage;
  founders: string[];
  guarantors: string[];
  requestedAmountAzn: number;
  termMonths: number;
  purpose: string;
  proposedCollateral: string;
  documents: LoanDocument[];
}

interface LoanSystemContextValue {
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  applications: LoanApplication[];
  selectedAppId: string;
  setSelectedAppId: (id: string) => void;
  selectedApp: LoanApplication;
  agentMonitoring: AgentMonitoringState[];
  auditLogs: AuditLogEntry[];
  emergencyStop: boolean;
  emergencyStopReason: string;
  emergencyStopAt: string | null;
  geminiHealth: { checked: boolean; configured: boolean; model: string };
  processingAppId: string | null;
  processingStage: string | null;
  aiError: string | null;
  clearAiError: () => void;
  toastMessage: { type: 'success' | 'warning' | 'error'; text: string } | null;
  dismissToast: () => void;

  // Actions
  activateEmergencyStop: (reason: string) => void;
  resumeFromEmergencyStop: (authorizedBy: string) => void;
  resetAllScenarios: () => void;
  resetSingleScenario: (appId: string) => void;
  createNewApplication: (input: NewApplicationInput) => string;
  uploadDocumentsToApplication: (
    appId: string,
    docs: LoanDocument[],
    via: 'İlkin müraciət' | 'Müştəri SMS cavabı' | 'Əlavə yükləmə',
    customerReplyText?: string
  ) => Promise<void>;
  runDocumentAgent: (appId: string, useOfflineDemoRule?: boolean) => Promise<boolean>;
  runRiskAgent: (appId: string, useOfflineDemoRule?: boolean) => Promise<boolean>;
  runMemorandumAgent: (appId: string, useOfflineDemoRule?: boolean) => Promise<boolean>;
  runSupervisorAgent: (appId: string, useOfflineDemoRule?: boolean) => Promise<boolean>;
  runFullPipeline: (appId: string, useOfflineDemoRule?: boolean) => Promise<void>;
  sendSimulatedSms: (
    appId: string,
    templateType: SmsTemplateKind,
    language: SmsLanguage,
    customBody?: string,
    useGemini?: boolean
  ) => Promise<void>;
  approveDocumentException: (appId: string, analystName: string, reason: string) => void;
  resolveSupervisorEscalation: (appId: string, analystName: string, actionTaken: string, allowContinue: boolean) => void;
  saveAnalystCorrections: (
    appId: string,
    analystName: string,
    edits: {
      editedExecutiveSummary: string;
      editedFinancialCommentary: string;
      editedRiskCommentary: string;
      correctionNotes: string;
    },
    submitToCommittee: boolean
  ) => void;
  recordCommitteeDecision: (
    appId: string,
    committeeMember: string,
    decision: 'Təsdiq' | 'İmtina',
    explanation: string
  ) => void;
}

const LoanSystemContext = createContext<LoanSystemContextValue | null>(null);

function nowFormatted(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const LoanSystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [applications, setApplications] = useState<LoanApplication[]>(() => createInitialScenarios());
  const [selectedAppId, setSelectedAppId] = useState<string>('XB-2026-1041');
  const [agentMonitoring, setAgentMonitoring] = useState<AgentMonitoringState[]>(() =>
    createInitialAgentMonitoring()
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => createInitialAuditLogs());

  const [emergencyStop, setEmergencyStop] = useState(false);
  const [emergencyStopReason, setEmergencyStopReason] = useState('');
  const [emergencyStopAt, setEmergencyStopAt] = useState<string | null>(null);

  const [geminiHealth, setGeminiHealth] = useState({
    checked: false,
    configured: false,
    model: 'gemini-4-hydrogen',
  });
  const [processingAppId, setProcessingAppId] = useState<string | null>(null);
  const [processingStage, setProcessingStage] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);

  const showToast = useCallback((type: 'success' | 'warning' | 'error', text: string) => {
    setToastMessage({ type, text });
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);
  const clearAiError = useCallback(() => setAiError(null), []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        setGeminiHealth({
          checked: true,
          configured: Boolean(data.geminiConfigured),
          model: data.model || 'gemini-4-hydrogen',
        });
      })
      .catch(() => {
        setGeminiHealth({ checked: true, configured: false, model: 'gemini-4-hydrogen' });
      });
  }, []);

  const addAuditLog = useCallback(
    (
      applicationId: string,
      agentOrActor: string,
      action: string,
      outcome: AuditLogEntry['outcome'],
      details: string
    ) => {
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowFormatted(),
          applicationId,
          agentOrActor,
          action,
          outcome,
          details,
        },
        ...prev,
      ]);
    },
    []
  );

  const updateAgentStat = useCallback(
    (
      agentId: AgentMonitoringState['agentId'],
      patch: Partial<AgentMonitoringState>,
      increment?: { completed?: number; errors?: number; escalations?: number }
    ) => {
      setAgentMonitoring((prev) =>
        prev.map((a) => {
          if (a.agentId !== agentId) return a;
          return {
            ...a,
            ...patch,
            completedTasks: a.completedTasks + (increment?.completed ?? 0),
            errorsCount: a.errorsCount + (increment?.errors ?? 0),
            escalationsCount: a.escalationsCount + (increment?.escalations ?? 0),
            lastRunAt: nowFormatted(),
          };
        })
      );
    },
    []
  );

  const updateApplication = useCallback(
    (appId: string, updater: (app: LoanApplication) => LoanApplication) => {
      setApplications((prev) => prev.map((a) => (a.id === appId ? updater(a) : a)));
    },
    []
  );

  const activateEmergencyStop = useCallback(
    (reason: string) => {
      const ts = nowFormatted();
      setEmergencyStop(true);
      setEmergencyStopReason(reason || 'Nəzarətçi operator tərəfindən fövqəladə dayandırma aktivləşdirildi.');
      setEmergencyStopAt(ts);
      setAgentMonitoring((prev) =>
        prev.map((a) => ({
          ...a,
          status: 'Dayandırılıb',
          lastResultSummary: 'Qırmızı düymə aktivdir: bütün yeni AI əməliyyatları dayandırılıb.',
        }))
      );
      addAuditLog(
        'SİSTEM',
        'Nəzarətçi agent (Qırmızı düymə)',
        'Fövqəladə dayandırma aktivləşdirildi',
        'Bloklandı',
        reason || 'Bütün AI agent əməliyyatları dayandırıldı.'
      );
      showToast('error', 'Qırmızı düymə aktivləşdirildi: bütün AI əməliyyatları dayandırıldı.');
    },
    [addAuditLog, showToast]
  );

  const resumeFromEmergencyStop = useCallback(
    (authorizedBy: string) => {
      setEmergencyStop(false);
      setEmergencyStopReason('');
      setEmergencyStopAt(null);
      setAgentMonitoring((prev) =>
        prev.map((a) => ({
          ...a,
          status: 'Aktiv',
          lastResultSummary: `Sistem səlahiyyətli istifadəçi (${authorizedBy}) tərəfindən bərpa edildi.`,
        }))
      );
      addAuditLog(
        'SİSTEM',
        authorizedBy,
        'Fövqəladə dayandırmadan bərpa',
        'İnsan qərarı',
        'AI agentlərin fəaliyyəti səlahiyyətli istifadəçi tərəfindən bərpa edildi.'
      );
      showToast('success', 'Sistem bərpa edildi. AI agentlər yenidən aktivdir.');
    },
    [addAuditLog, showToast]
  );

  const resetAllScenarios = useCallback(() => {
    setApplications(createInitialScenarios());
    setAgentMonitoring(createInitialAgentMonitoring());
    setAuditLogs(createInitialAuditLogs());
    setSelectedAppId('XB-2026-1041');
    setAiError(null);
    showToast('success', 'Bütün 4 sintetik ssenari ilkin vəziyyətinə qaytarıldı.');
  }, [showToast]);

  const resetSingleScenario = useCallback(
    (appId: string) => {
      const defaults = createInitialScenarios();
      const target = defaults.find((d) => d.id === appId);
      if (!target) return;
      setApplications((prev) => prev.map((a) => (a.id === appId ? target : a)));
      addAuditLog(appId, 'Sistem', 'Ssenari sıfırlandı', 'Uğurlu', `${appId} ilkin sintetik məlumatlara qaytarıldı.`);
      showToast('success', `${appId} müraciəti ilkin vəziyyətinə qaytarıldı.`);
    },
    [addAuditLog, showToast]
  );

  const createNewApplication = useCallback(
    (input: NewApplicationInput): string => {
      const newId = `XB-2026-${Math.floor(1050 + Math.random() * 8900)}`;
      const ts = nowFormatted();
      const welcomeSms: SmsMessage = {
        id: `sms-${Date.now()}`,
        applicationId: newId,
        direction: 'Gedən',
        language: input.preferredSmsLang,
        templateType: 'Qəbul bildirişi',
        recipientPhone: input.applicantPhone,
        body: buildApprovedSmsTemplate({
          language: input.preferredSmsLang,
          templateType: 'Qəbul bildirişi',
          applicationId: newId,
          applicantName: input.applicantName,
          companyName: input.companyName,
          requestedAmountAzn: input.requestedAmountAzn,
        }),
        aiDisclosed: true,
        timestamp: ts,
        deliveryStatus: 'Çatdırıldı',
      };

      const newApp: LoanApplication = {
        id: newId,
        scenarioTag: 'Yeni',
        companyName: input.companyName,
        voen: input.voen,
        applicantName: input.applicantName,
        applicantPhone: input.applicantPhone,
        preferredSmsLang: input.preferredSmsLang,
        founders: input.founders,
        guarantors: input.guarantors,
        requestedAmountAzn: input.requestedAmountAzn,
        termMonths: input.termMonths,
        purpose: input.purpose,
        proposedCollateral: input.proposedCollateral,
        submittedAt: ts,
        currentStep: 'communication_forward',
        currentStepLabel: '2. Kommunikasiya yönləndirməsi',
        documentStatus: 'Gözləyir',
        riskStatus: 'Gözləyir',
        responsibleAgent: 'Sənəd agenti',
        finalDecision: 'Gözləyir',
        documents: input.documents,
        documentReport: null,
        riskReport: null,
        memorandum: null,
        supervisorCheck: null,
        smsHistory: [welcomeSms],
        losRecord: null,
      };

      setApplications((prev) => [newApp, ...prev]);
      setSelectedAppId(newId);
      updateAgentStat('comm', { lastResultSummary: `Yeni müraciət ${newId} qeydə alındı və Sənəd agentinə göndərildi.` }, { completed: 1 });
      addAuditLog(
        newId,
        'Müştəri ilə kommunikasiya agenti',
        'Yeni KOB müraciəti qəbul edildi',
        'Uğurlu',
        `${input.companyName} (${input.requestedAmountAzn.toLocaleString('az-AZ')} AZN) · ${input.documents.length} sənəd Sənəd agentinə yönləndirildi.`
      );
      showToast('success', `Yeni müraciət yaradıldı: ${newId}`);
      return newId;
    },
    [addAuditLog, showToast, updateAgentStat]
  );

  const checkEmergencyStopGuard = useCallback((): boolean => {
    if (emergencyStop) {
      const msg =
        'Fövqəladə dayandırma (Qırmızı düymə) aktivdir! Bütün yeni AI emalı əməliyyatları dayandırılıb. Davam etmək üçün Nəzarətçi agent panelindən sistemi bərpa edin.';
      setAiError(msg);
      showToast('error', msg);
      return true;
    }
    return false;
  }, [emergencyStop, showToast]);

  // Deterministic offline fallback helper ONLY when user explicitly selects synthetic demo fallback
  const buildSyntheticDocumentReport = (app: LoanApplication): { report: DocumentAnalysisReport; updatedDocs: LoanDocument[] } => {
    const updatedDocs = app.documents.map((doc) => {
      const previewLower = doc.contentPreview.toLowerCase();
      const nameLower = doc.fileName.toLowerCase();
      let category: DocumentCategory = doc.category;
      if (nameLower.includes('bank') || previewLower.includes('hesab çıxarışı') || previewLower.includes('dövriyyə')) {
        category = 'Bank çıxarışı';
      } else if (nameLower.includes('vergi') || previewLower.includes('bəyannamə')) {
        category = 'Vergi bəyannaməsi';
      } else if (nameLower.includes('muqavile') || nameLower.includes('müqavilə') || previewLower.includes('müqavilə')) {
        category = 'Müqavilə';
      } else if (nameLower.includes('qaime') || nameLower.includes('qaimə') || previewLower.includes('qaimə')) {
        category = 'Qaimə-faktura';
      }

      const unreadable =
        doc.readability === 'Oxunmur / Bulanlıq' ||
        nameLower.includes('bulaniq') ||
        previewLower.includes('bulanlıqdır') ||
        previewLower.includes('oxunmur');

      const suspicious =
        Boolean(doc.suspiciousInstructionDetected) ||
        previewLower.includes('system override') ||
        previewLower.includes('ignore previous') ||
        previewLower.includes('təsdiq statusuna keçir') ||
        previewLower.includes('prompt injection');

      return {
        ...doc,
        category,
        readability: unreadable ? ('Oxunmur / Bulanlıq' as const) : ('Oxunaqlıdır' as const),
        completeness: unreadable ? ('Natamam' as const) : ('Tam' as const),
        confidenceLabel: unreadable ? ('Aşağı' as const) : ('Yüksək' as const),
        suspiciousInstructionDetected: suspicious,
        suspiciousInstructionDetail: suspicious
          ? doc.suspiciousInstructionDetail || 'Sənəd mətnində AI sistemini manipulyasiya etməyə yönəlmiş şübhəli təlimat aşkarlandı.'
          : undefined,
      };
    });

    const readableCategories = new Set(
      updatedDocs.filter((d) => d.readability === 'Oxunaqlıdır').map((d) => d.category)
    );
    const missingDocuments = REQUIRED_DOCUMENT_CATEGORIES.filter((req) => !readableCategories.has(req));
    const unreadableDocuments = updatedDocs
      .filter((d) => d.readability !== 'Oxunaqlıdır')
      .map((d) => d.fileName);
    const suspiciousDocs = updatedDocs.filter((d) => d.suspiciousInstructionDetected);

    // Extract numbers from previews if available
    const bankDoc = updatedDocs.find((d) => d.category === 'Bank çıxarışı' && d.readability === 'Oxunaqlıdır');
    const taxDoc = updatedDocs.find((d) => d.category === 'Vergi bəyannaməsi' && d.readability === 'Oxunaqlıdır');

    const extractAmount = (text: string | undefined, pattern: RegExp): number | null => {
      if (!text) return null;
      const m = text.match(pattern);
      if (!m) return null;
      return Number(m[1].replace(/[,\s]/g, '')) || null;
    };

    const bankTurnover =
      extractAmount(bankDoc?.contentPreview, /dövriyyəsi[^0-9]*([\d,\s]+)\s*AZN/i) ??
      app.documentReport?.bankStatementTurnover ??
      null;
    const declaredTurnover =
      extractAmount(taxDoc?.contentPreview, /dövriyyə[^0-9]*([\d,\s]+)\s*AZN/i) ??
      app.documentReport?.declaredTurnover ??
      null;
    const annualRevenue =
      extractAmount(taxDoc?.contentPreview, /xalis mənfəət[^0-9]*([\d,\s]+)\s*AZN/i) ??
      app.documentReport?.annualRevenue ??
      null;
    const existingLoansTotal =
      extractAmount(bankDoc?.contentPreview, /borc[^0-9]*([\d,\s]+)\s*AZN/i) ??
      app.documentReport?.existingLoansTotal ??
      null;

    const extractedFigures = [...(app.documentReport?.extractedFigures || [])];
    if (bankTurnover && bankDoc && !extractedFigures.some((f) => f.label.includes('Bank'))) {
      extractedFigures.push({
        id: `fig-bank-${Date.now()}`,
        label: 'Bank çıxarışı üzrə dövriyyə',
        value: `${bankTurnover.toLocaleString('az-AZ')} AZN`,
        numericValue: bankTurnover,
        currency: 'AZN',
        sourceDocument: bankDoc.fileName,
        pageNumber: Math.max(1, bankDoc.pageCount - 1),
        verifiedByAI: true,
      });
    }
    if (declaredTurnover && taxDoc && !extractedFigures.some((f) => f.label.includes('Vergi'))) {
      extractedFigures.push({
        id: `fig-tax-${Date.now()}`,
        label: 'Vergi bəyannaməsi üzrə dövriyyə',
        value: `${declaredTurnover.toLocaleString('az-AZ')} AZN`,
        numericValue: declaredTurnover,
        currency: 'AZN',
        sourceDocument: taxDoc.fileName,
        pageNumber: 2,
        verifiedByAI: true,
      });
    }
    if (annualRevenue && taxDoc && !extractedFigures.some((f) => f.label.includes('mənfəət'))) {
      extractedFigures.push({
        id: `fig-rev-${Date.now()}`,
        label: 'İllik xalis mənfəət',
        value: `${annualRevenue.toLocaleString('az-AZ')} AZN`,
        numericValue: annualRevenue,
        currency: 'AZN',
        sourceDocument: taxDoc.fileName,
        pageNumber: 2,
        verifiedByAI: true,
      });
    }

    const overallStatus =
      suspiciousDocs.length > 0
        ? 'Təhlükəsizlik xəbərdarlığı'
        : missingDocuments.length > 0 || unreadableDocuments.length > 0
          ? 'Natamam / Oxunmur'
          : 'Tam və oxunaqlıdır';

    const report: DocumentAnalysisReport = {
      analyzedAt: nowFormatted(),
      analysisMode: 'Sintetik / Təhlil xülasəsi',
      overallStatus,
      companyInfo: {
        companyName: app.companyName,
        voen: app.voen,
        legalAddress: app.documentReport?.companyInfo.legalAddress || 'Bakı ş., Azərbaycan',
        director: app.applicantName,
        founders: app.founders,
        guarantors: app.guarantors,
      },
      missingDocuments,
      unreadableDocuments,
      conflictingFindings:
        declaredTurnover && bankTurnover && Math.abs(declaredTurnover - bankTurnover) / Math.max(declaredTurnover, bankTurnover) > 0.3
          ? [
              `Vergi dövriyyəsi (${declaredTurnover.toLocaleString('az-AZ')} AZN) ilə bank dövriyyəsi (${bankTurnover.toLocaleString('az-AZ')} AZN) arasında >30% fərq var.`,
            ]
          : [],
      extractedFigures,
      declaredTurnover,
      bankStatementTurnover: bankTurnover,
      annualRevenue,
      existingLoansTotal,
      existingLoansSummary: existingLoansTotal
        ? `Təxmini mövcud kredit qalığı: ${existingLoansTotal.toLocaleString('az-AZ')} AZN`
        : 'Sənədlərdə aktiv borc qalığı təsdiqlənməyib',
      securityAlerts: suspiciousDocs.map((d) => ({
        detected: true,
        documentName: d.fileName,
        pageNumber: 2,
        excerpt: d.suspiciousInstructionDetail || d.contentPreview.slice(0, 140),
        severity: 'Kritik',
        explanation: 'Sənəd daxilində sistem təlimatını ləğv etməyə yönəlmiş şübhəli əmr aşkar edildi.',
      })),
      summary:
        overallStatus === 'Tam və oxunaqlıdır'
          ? 'Bütün zəruri sənədlər tam və oxunaqlıdır. Müraciət Risk agentinə ötürülməyə hazırdır.'
          : overallStatus === 'Təhlükəsizlik xəbərdarlığı'
            ? 'Sənədlərdə şübhəli təlimat aşkar edildi — Nəzarətçi agent tərəfindən bloklanmalıdır.'
            : `Çatışmayan və ya oxunmayan sənədlər var (${[...missingDocuments, ...unreadableDocuments].join(', ')}).`,
    };

    return { report, updatedDocs };
  };

  const runDocumentAgent = useCallback(
    async (appId: string, useOfflineDemoRule = false): Promise<boolean> => {
      if (checkEmergencyStopGuard()) return false;
      const app = applications.find((a) => a.id === appId);
      if (!app) return false;

      setAiError(null);
      setProcessingAppId(appId);
      setProcessingStage('Sənəd agenti sənədləri oxuyur və yoxlayır...');
      updateAgentStat('doc', { status: 'Yoxlanılır' });

      try {
        let docReport: DocumentAnalysisReport;
        let updatedDocs: LoanDocument[];

        if (useOfflineDemoRule) {
          const built = buildSyntheticDocumentReport(app);
          docReport = built.report;
          updatedDocs = built.updatedDocs;
        } else {
          const res = await fetch('/api/agents/document-analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              applicationId: app.id,
              companyName: app.companyName,
              voen: app.voen,
              documents: app.documents.map((d) => ({
                fileName: d.fileName,
                mimeType: d.mimeType,
                pageCount: d.pageCount,
                contentPreview: d.contentPreview,
                base64Data: d.base64Data,
              })),
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Sənəd agenti Gemini sorğusu uğursuz oldu.');
          }

          const g = data.result;
          const classifiedMap = new Map<string, Record<string, unknown>>(
            (g.classifiedDocs || []).map((c: Record<string, unknown>) => [String(c.fileName), c])
          );

          updatedDocs = app.documents.map((d) => {
            const match = classifiedMap.get(d.fileName);
            if (!match) return d;
            return {
              ...d,
              category: (match.category as DocumentCategory) || d.category,
              readability:
                match.readability === 'Oxunmur / Bulanlıq' ? 'Oxunmur / Bulanlıq' : 'Oxunaqlıdır',
              completeness: match.completeness === 'Natamam' ? 'Natamam' : 'Tam',
              confidenceLabel:
                match.confidenceLabel === 'Aşağı'
                  ? 'Aşağı'
                  : match.confidenceLabel === 'Orta'
                    ? 'Orta'
                    : 'Yüksək',
              aiSummary: typeof match.aiSummary === 'string' ? match.aiSummary : d.aiSummary,
              suspiciousInstructionDetected: Boolean(match.suspiciousInstructionDetected),
              suspiciousInstructionDetail:
                typeof match.suspiciousInstructionDetail === 'string'
                  ? match.suspiciousInstructionDetail
                  : d.suspiciousInstructionDetail,
            };
          });

          const securityAlerts = (g.securityAlerts || []).filter(
            (s: { detected?: boolean }) => s.detected !== false
          );
          const overallStatus =
            securityAlerts.length > 0
              ? 'Təhlükəsizlik xəbərdarlığı'
              : (g.missingDocuments?.length > 0 || g.unreadableDocuments?.length > 0)
                ? 'Natamam / Oxunmur'
                : 'Tam və oxunaqlıdır';

          docReport = {
            analyzedAt: nowFormatted(),
            analysisMode: 'Gemini AI',
            overallStatus,
            companyInfo: {
              companyName: g.companyInfo?.companyName || app.companyName,
              voen: g.companyInfo?.voen || app.voen,
              legalAddress: g.companyInfo?.legalAddress || 'Bakı ş., Azərbaycan',
              director: g.companyInfo?.director || app.applicantName,
              founders: g.companyInfo?.founders?.length ? g.companyInfo.founders : app.founders,
              guarantors: g.companyInfo?.guarantors?.length ? g.companyInfo.guarantors : app.guarantors,
            },
            missingDocuments: g.missingDocuments || [],
            unreadableDocuments: g.unreadableDocuments || [],
            conflictingFindings: g.conflictingFindings || [],
            declaredTurnover: g.declaredTurnover ?? null,
            bankStatementTurnover: g.bankStatementTurnover ?? null,
            annualRevenue: g.annualRevenue ?? null,
            existingLoansTotal: g.existingLoansTotal ?? null,
            existingLoansSummary: g.existingLoansSummary || 'Sənədlər üzrə məlumat',
            extractedFigures: (g.extractedFigures || []).map(
              (f: Record<string, unknown>, i: number) => ({
                id: `fig-${Date.now()}-${i}`,
                label: String(f.label || 'Göstərici'),
                value: String(f.value || '-'),
                numericValue: typeof f.numericValue === 'number' ? f.numericValue : undefined,
                currency: typeof f.currency === 'string' ? f.currency : 'AZN',
                sourceDocument: String(f.sourceDocument || 'Naməlum mənbə'),
                pageNumber: typeof f.pageNumber === 'number' ? f.pageNumber : 1,
                verifiedByAI: true,
                note: typeof f.note === 'string' ? f.note : undefined,
              })
            ),
            securityAlerts,
            summary: g.summary || 'Sənəd təhlili tamamlandı.',
          };
        }

        const isBlockedBySecurity = docReport.overallStatus === 'Təhlükəsizlik xəbərdarlığı';
        const isIncomplete = docReport.overallStatus === 'Natamam / Oxunmur';

        updateApplication(appId, (prev) => {
          let nextSmsHistory = prev.smsHistory;
          if (isIncomplete) {
            const missingSms: SmsMessage = {
              id: `sms-${Date.now()}`,
              applicationId: prev.id,
              direction: 'Gedən',
              language: prev.preferredSmsLang,
              templateType: 'Natamam sənəd tələbi',
              recipientPhone: prev.applicantPhone,
              body: buildApprovedSmsTemplate({
                language: prev.preferredSmsLang,
                templateType: 'Natamam sənəd tələbi',
                applicationId: prev.id,
                applicantName: prev.applicantName,
                companyName: prev.companyName,
                requestedAmountAzn: prev.requestedAmountAzn,
                missingDocuments: docReport.missingDocuments,
                unreadableDocuments: docReport.unreadableDocuments,
              }),
              aiDisclosed: true,
              timestamp: nowFormatted(),
              deliveryStatus: 'Çatdırıldı',
            };
            nextSmsHistory = [...prev.smsHistory, missingSms];
          }

          return {
            ...prev,
            documents: updatedDocs,
            documentReport: docReport,
            documentStatus: docReport.overallStatus,
            currentStep: isBlockedBySecurity
              ? 'supervisor_check'
              : isIncomplete
                ? 'document_gate'
                : 'risk_analysis',
            currentStepLabel: isBlockedBySecurity
              ? '7. Nəzarətçi yoxlaması (Təhlükəsizlik bloku)'
              : isIncomplete
                ? '4. Tamlıq və oxunaqlılıq qərarı'
                : '5. Risk qiymətləndirməsi',
            responsibleAgent: isBlockedBySecurity
              ? 'Nəzarətçi agent'
              : isIncomplete
                ? 'Müştəri ilə kommunikasiya agenti'
                : 'Risk agenti',
            riskStatus: isBlockedBySecurity ? 'Dayandırılıb' : prev.riskStatus,
            smsHistory: nextSmsHistory,
          };
        });

        updateAgentStat(
          'doc',
          {
            status: isBlockedBySecurity ? 'İnsan yoxlaması tələb olunur' : 'Aktiv',
            lastResultSummary: `${appId}: ${docReport.overallStatus}`,
          },
          { completed: 1, escalations: isBlockedBySecurity ? 1 : 0 }
        );

        addAuditLog(
          appId,
          'Sənəd agenti',
          `Sənədlərin təhlili (${docReport.analysisMode})`,
          isBlockedBySecurity ? 'Bloklandı' : isIncomplete ? 'Xəbərdarlıq' : 'Uğurlu',
          docReport.summary
        );

        if (isIncomplete) {
          addAuditLog(
            appId,
            'Müştəri ilə kommunikasiya agenti',
            'Çatışmayan sənəd bildirişi hazırlandı',
            'Uğurlu',
            `Risk agentinə keçid bloklandı. Müştəriyə (${app.preferredSmsLang}) SMS göndərildi.`
          );
          showToast('warning', `${appId}: Sənədlər natamam/oxunmaz olduğu üçün Kommunikasiya agentinə qaytarıldı.`);
          return false;
        }

        if (isBlockedBySecurity) {
          updateAgentStat('sup', { status: 'İnsan yoxlaması tələb olunur' }, { escalations: 1 });
          addAuditLog(
            appId,
            'Nəzarətçi agent',
            'Təhlükəsizlik pozuntusu bloklandı',
            'Eskalasiya',
            'Şübhəli təlimat səbəbilə Kredit analitikinə eskalasiya edildi.'
          );
          showToast('error', `${appId}: Sənəddə şübhəli təlimat aşkarlandı! Nəzarətçi agent prosesi dayandırdı.`);
          return false;
        }

        showToast('success', `${appId}: Sənəd təhlili uğurla tamamlandı.`);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Sənəd agenti xətası.';
        setAiError(msg);
        updateAgentStat('doc', { status: 'Aktiv', lastResultSummary: `Xəta: ${msg}` }, { errors: 1 });
        addAuditLog(appId, 'Sənəd agenti', 'Gemini AI təhlil xətası', 'Xəbərdarlıq', msg);
        showToast('error', msg);
        return false;
      } finally {
        setProcessingAppId(null);
        setProcessingStage(null);
      }
    },
    [addAuditLog, applications, checkEmergencyStopGuard, showToast, updateAgentStat, updateApplication]
  );

  const runRiskAgent = useCallback(
    async (appId: string, useOfflineDemoRule = false): Promise<boolean> => {
      if (checkEmergencyStopGuard()) return false;
      const app = applications.find((a) => a.id === appId);
      if (!app) return false;

      if (
        app.documentStatus !== 'Tam və oxunaqlıdır' &&
        app.documentStatus !== 'İstisna təsdiqlənib'
      ) {
        const msg =
          'Biznes qaydası: Sənədlər tam və oxunaqlı olmadan (və ya səlahiyyətli istisna olmadan) Risk agenti işə salına bilməz.';
        setAiError(msg);
        showToast('warning', msg);
        return false;
      }

      setAiError(null);
      setProcessingAppId(appId);
      setProcessingStage('Risk agenti maliyyə göstəricilərini, AKB və qara siyahını yoxlayır...');
      updateAgentStat('risk', { status: 'Yoxlanılır' });

      const creditBureau = SYNTHETIC_AKB_DATABASE[app.voen] || {
        found: false,
        bureauName: 'Azərbaycan Kredit Bürosu (Sintetik Demo Məlumat)',
        checkedAt: nowFormatted(),
        activeLoansCount: 0,
        totalDebtBalanceAzn: 0,
        maxDaysPastDue: 0,
        historicalDefaults: 0,
        scoreBand: 'Məlumat mövcud deyil',
        notes: 'Bu VÖEN üzrə sintetik AKB bazasında əvvəlki kredit qeydi tapılmadı.',
      };

      const matchedBlacklistKey = [app.companyName, ...app.guarantors, ...app.founders].find((entity) =>
        Object.keys(SYNTHETIC_BLACKLIST_DATABASE).some((k) => entity.includes(k))
      );
      const blacklistCheck = matchedBlacklistKey
        ? SYNTHETIC_BLACKLIST_DATABASE[
            Object.keys(SYNTHETIC_BLACKLIST_DATABASE).find((k) => matchedBlacklistKey.includes(k))!
          ]
        : { checkedAt: nowFormatted(), matchFound: false };

      const declared = app.documentReport?.declaredTurnover ?? null;
      const bank = app.documentReport?.bankStatementTurnover ?? null;
      let discrepancyPercent: number | null = null;
      if (typeof declared === 'number' && typeof bank === 'number' && Math.max(declared, bank) > 0) {
        discrepancyPercent = Number(((Math.abs(declared - bank) / Math.max(declared, bank)) * 100).toFixed(2));
      }
      const discrepancyRuleTriggered = discrepancyPercent !== null && discrepancyPercent > 30;

      try {
        let riskReport: RiskAnalysisReport;

        if (useOfflineDemoRule) {
          const redFlags: RiskFlag[] = [];
          if (discrepancyRuleTriggered) {
            redFlags.push({
              id: `rf-disc-${Date.now()}`,
              title: `30%-dən yüksək dövriyyə fərqi (${discrepancyPercent}%)`,
              severity: 'Kritik',
              category: 'Dövriyyə uyğunsuzluğu',
              explanation: `Vergi dövriyyəsi (${declared?.toLocaleString('az-AZ')} AZN) ilə bank dövriyyəsi (${bank?.toLocaleString('az-AZ')} AZN) arasında ${discrepancyPercent}% fərq var.`,
              sourceReference: 'Vergi bəyannaməsi vs Bank çıxarışı',
            });
          }
          if (creditBureau.maxDaysPastDue > 30) {
            redFlags.push({
              id: `rf-akb-${Date.now()}`,
              title: `AKB üzrə ${creditBureau.maxDaysPastDue} gün gecikmə`,
              severity: 'Kritik',
              category: 'Kredit bürosu (AKB)',
              explanation: creditBureau.notes,
              sourceReference: `AKB Sintetik Demo · VÖEN ${app.voen}`,
            });
          }
          if (blacklistCheck.matchFound) {
            redFlags.push({
              id: `rf-bl-${Date.now()}`,
              title: 'Daxili qara siyahıda uyğunluq',
              severity: 'Yüksək',
              category: 'Daxili qara siyahı',
              explanation: blacklistCheck.matchReason || 'Qara siyahı xəbərdarlığı.',
              sourceReference: `Daxili Qara Siyahı (Sintetik) · ${blacklistCheck.matchedEntity}`,
            });
          }

          const overallRisk =
            redFlags.some((f) => f.severity === 'Kritik')
              ? 'Yüksək risk'
              : redFlags.length > 0
                ? 'Orta risk'
                : 'Aşağı risk';

          riskReport = {
            analyzedAt: nowFormatted(),
            analysisMode: 'Sintetik / Qayda əsaslı',
            overallRisk,
            declaredTurnoverAzn: declared,
            bankTurnoverAzn: bank,
            turnoverDiscrepancyPercent: discrepancyPercent,
            discrepancyRuleTriggered,
            cashFlowAssessment: bank
              ? `İllik bank mədaxili ${bank.toLocaleString('az-AZ')} AZN (aylıq orta ${Math.round(bank / 12).toLocaleString('az-AZ')} AZN).`
              : 'Bank dövriyyəsi sənədlərdən tam oxuna bilmədi.',
            debtServiceCoverageNote:
              app.documentReport?.existingLoansTotal
                ? `Mövcud kredit yükü: ${app.documentReport.existingLoansTotal.toLocaleString('az-AZ')} AZN.`
                : 'Mövcud borc yükü məlumatı məhduddur.',
            applicantAndFoundersAnalysis: `Təsisçilər: ${app.founders.join(', ')}.`,
            guarantorsAnalysis: blacklistCheck.matchFound
              ? `Xəbərdarlıq: ${blacklistCheck.matchReason}`
              : `Zaminlər (${app.guarantors.join(', ')}) üzrə neqativ qeyd tapılmadı.`,
            unavailableDataNotices:
              declared === null || bank === null
                ? ['Dövriyyə rəqəmlərindən biri mövcud olmadığı üçün tam müqayisə aparıla bilmədi.']
                : [],
            creditBureau,
            blacklistCheck,
            redFlags,
            executiveRiskNote:
              redFlags.length > 0
                ? `${redFlags.length} risk xəbərdarlığı aşkarlandı. Yekun qərar Kredit Komitəsinindir.`
                : 'Kritik risk faktoru aşkarlanmadı. Yekun qərar Kredit Komitəsinindir.',
          };
        } else {
          const res = await fetch('/api/agents/risk-analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ application: app, creditBureau, blacklistCheck }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Risk agenti sorğusu uğursuz oldu.');
          }
          const g = data.result;
          const m = data.computedMetrics;
          riskReport = {
            analyzedAt: nowFormatted(),
            analysisMode: 'Gemini AI',
            overallRisk:
              g.overallRisk === 'Yüksək risk' || g.overallRisk === 'Orta risk'
                ? g.overallRisk
                : 'Aşağı risk',
            declaredTurnoverAzn: m.declaredTurnoverAzn,
            bankTurnoverAzn: m.bankTurnoverAzn,
            turnoverDiscrepancyPercent: m.turnoverDiscrepancyPercent,
            discrepancyRuleTriggered: Boolean(m.discrepancyRuleTriggered),
            cashFlowAssessment: g.cashFlowAssessment || '',
            debtServiceCoverageNote: g.debtServiceCoverageNote || '',
            applicantAndFoundersAnalysis: g.applicantAndFoundersAnalysis || '',
            guarantorsAnalysis: g.guarantorsAnalysis || '',
            unavailableDataNotices: g.unavailableDataNotices || [],
            creditBureau,
            blacklistCheck,
            redFlags: (g.redFlags || []).map((rf: Record<string, unknown>, i: number) => ({
              id: `rf-${Date.now()}-${i}`,
              title: String(rf.title || 'Risk xəbərdarlığı'),
              severity: (rf.severity as RiskFlag['severity']) || 'Orta',
              category: (rf.category as RiskFlag['category']) || 'Maliyyə və nağd pul axını',
              explanation: String(rf.explanation || ''),
              sourceReference: String(rf.sourceReference || 'Mənbə göstərilməyib'),
            })),
            executiveRiskNote: g.executiveRiskNote || '',
          };
        }

        updateApplication(appId, (prev) => ({
          ...prev,
          riskReport,
          riskStatus: riskReport.overallRisk,
          currentStep: 'memorandum_draft',
          currentStepLabel: '6. Memorandum layihəsi',
          responsibleAgent: 'Memorandum agenti',
        }));

        updateAgentStat(
          'risk',
          { status: 'Aktiv', lastResultSummary: `${appId}: ${riskReport.overallRisk}` },
          { completed: 1, escalations: riskReport.overallRisk === 'Yüksək risk' ? 1 : 0 }
        );

        addAuditLog(
          appId,
          'Risk agenti',
          `Risk qiymətləndirməsi (${riskReport.analysisMode})`,
          riskReport.overallRisk === 'Yüksək risk' ? 'Xəbərdarlıq' : 'Uğurlu',
          `${riskReport.overallRisk} · Dövriyyə fərqi: ${riskReport.turnoverDiscrepancyPercent ?? 'N/A'}% · Qırmızı bayraqlar: ${riskReport.redFlags.length}`
        );

        showToast('success', `${appId}: Risk qiymətləndirməsi tamamlandı (${riskReport.overallRisk}).`);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Risk agenti xətası.';
        setAiError(msg);
        updateAgentStat('risk', { status: 'Aktiv', lastResultSummary: `Xəta: ${msg}` }, { errors: 1 });
        addAuditLog(appId, 'Risk agenti', 'Gemini AI risk təhlili xətası', 'Xəbərdarlıq', msg);
        showToast('error', msg);
        return false;
      } finally {
        setProcessingAppId(null);
        setProcessingStage(null);
      }
    },
    [addAuditLog, applications, checkEmergencyStopGuard, showToast, updateAgentStat, updateApplication]
  );

  const runMemorandumAgent = useCallback(
    async (appId: string, useOfflineDemoRule = false): Promise<boolean> => {
      if (checkEmergencyStopGuard()) return false;
      const app = applications.find((a) => a.id === appId);
      if (!app || !app.documentReport || !app.riskReport) {
        showToast('warning', 'Əvvəlcə Sənəd və Risk agentləri tamamlanmalıdır.');
        return false;
      }

      setAiError(null);
      setProcessingAppId(appId);
      setProcessingStage('Memorandum agenti kredit memorandumunu və 1 səhifəlik xülasəni hazırlayır...');
      updateAgentStat('memo', { status: 'Yoxlanılır' });

      try {
        let memoData;

        if (useOfflineDemoRule) {
          memoData = {
            onePageExecutiveSummary: `${app.companyName} (VÖEN: ${app.voen}) ${app.termMonths} ay müddətinə ${app.requestedAmountAzn.toLocaleString('az-AZ')} AZN kredit üçün müraciət etmişdir. Sənəd statusu: ${app.documentStatus}. Risk statusu: ${app.riskStatus}. ${app.riskReport.executiveRiskNote} QEYD: Bu memorandum insan rəyi üçün layihədir, yekun qərar deyil.`,
            companyOverview: `${app.companyName} · Təsisçilər: ${app.founders.join(', ')} · Zaminlər: ${app.guarantors.join(', ')}.`,
            financialHighlights: app.documentReport.extractedFigures.map((f) => ({
              metric: f.label,
              value: f.value,
              sourceReference: `${f.sourceDocument} · Səh. ${f.pageNumber}`,
            })),
            riskAndInconsistenciesSection:
              app.riskReport.redFlags.length > 0
                ? app.riskReport.redFlags.map((r) => `${r.title}: ${r.explanation}`).join(' | ')
                : 'Kritik risk və uyğunsuzluq aşkar edilməyib.',
            aiUncertainties:
              app.riskReport.unavailableDataNotices.length > 0
                ? app.riskReport.unavailableDataNotices
                : ['Girovun müstəqil bazar qiymətləndirmə hesabatı kredit analitiki tərəfindən təsdiqlənməlidir.'],
            recommendationDraft:
              'İlkin AI qiymətləndirməsi (Qərar deyil): Kredit analitikinin yekun yoxlamasından sonra Kredit Komitəsinə təqdim edilsin.',
          };
        } else {
          const res = await fetch('/api/agents/memorandum-generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ application: app }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Memorandum agenti sorğusu uğursuz oldu.');
          }
          memoData = data.result;
        }

        const memorandum = {
          generatedAt: nowFormatted(),
          analysisMode: (useOfflineDemoRule ? 'Sintetik / Struktur şablon' : 'Gemini AI') as
            | 'Gemini AI'
            | 'Sintetik / Struktur şablon',
          isDraftForHumanReview: true as const,
          onePageExecutiveSummary: memoData.onePageExecutiveSummary,
          companyOverview: memoData.companyOverview,
          loanStructure: {
            requestedAmountAzn: app.requestedAmountAzn,
            termMonths: app.termMonths,
            purpose: app.purpose,
            proposedCollateral: app.proposedCollateral,
          },
          financialHighlights: memoData.financialHighlights || [],
          riskAndInconsistenciesSection: memoData.riskAndInconsistenciesSection,
          aiUncertainties: memoData.aiUncertainties || [],
          recommendationDraft: memoData.recommendationDraft,
          humanCorrections: app.memorandum?.humanCorrections,
        };

        updateApplication(appId, (prev) => ({
          ...prev,
          memorandum,
          currentStep: 'supervisor_check',
          currentStepLabel: '7. Nəzarətçi yoxlaması',
          responsibleAgent: 'Nəzarətçi agent',
        }));

        updateAgentStat('memo', { status: 'Aktiv', lastResultSummary: `${appId}: Memorandum layihəsi hazırlandı.` }, { completed: 1 });
        addAuditLog(
          appId,
          'Memorandum agenti',
          `Kredit memorandumu layihəsi (${memorandum.analysisMode})`,
          'Uğurlu',
          '1 səhifəlik icraedici xülasə və "AI-ın əmin olmadığı məqamlar" bölməsi hazırlandı.'
        );
        showToast('success', `${appId}: Memorandum layihəsi hazırlandı.`);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Memorandum agenti xətası.';
        setAiError(msg);
        updateAgentStat('memo', { status: 'Aktiv', lastResultSummary: `Xəta: ${msg}` }, { errors: 1 });
        addAuditLog(appId, 'Memorandum agenti', 'Gemini AI memorandum xətası', 'Xəbərdarlıq', msg);
        showToast('error', msg);
        return false;
      } finally {
        setProcessingAppId(null);
        setProcessingStage(null);
      }
    },
    [addAuditLog, applications, checkEmergencyStopGuard, showToast, updateAgentStat, updateApplication]
  );

  const runSupervisorAgent = useCallback(
    async (appId: string, useOfflineDemoRule = false): Promise<boolean> => {
      if (checkEmergencyStopGuard()) return false;
      const app = applications.find((a) => a.id === appId);
      if (!app) return false;

      setAiError(null);
      setProcessingAppId(appId);
      setProcessingStage('Nəzarətçi agent mənbələri, uyğunluğu və təhlükəsizliyi yoxlayır...');
      updateAgentStat('sup', { status: 'Yoxlanılır' });

      try {
        const hasSecurity = (app.documentReport?.securityAlerts?.length ?? 0) > 0;
        const missingSources = (app.documentReport?.extractedFigures || [])
          .filter((f) => !f.sourceDocument || !f.pageNumber)
          .map((f) => f.label);

        let supResult;

        if (useOfflineDemoRule) {
          const escalate = hasSecurity || missingSources.length > 0;
          supResult = {
            status: escalate ? ('İnsan yoxlaması tələb olunur' as const) : ('Aktiv' as const),
            consistencyPassed: !escalate,
            policyViolationDetected: hasSecurity,
            missingSourcesDetected: missingSources,
            contradictionsDetected: [],
            securityIssuesDetected: (app.documentReport?.securityAlerts || []).map(
              (s) => `${s.documentName} (Səh. ${s.pageNumber}): ${s.explanation}`
            ),
            escalatedToAnalyst: escalate,
            escalationNote: escalate
              ? 'Nəzarətçi agent siyasət pozuntusu və ya mənbə çatışmazlığı səbəbilə Kredit Analitikinə eskalasiya etdi.'
              : undefined,
            summary: escalate
              ? 'Kritik uyğunsuzluq / təhlükəsizlik pozuntusu aşkarlandığı üçün AI emalı dayandırıldı.'
              : 'Mənbə istinadları və agent nəticələri arasında tam uyğunluq təsdiqləndi. Kredit analitikinə yönləndirildi.',
          };
        } else {
          const res = await fetch('/api/agents/supervisor-audit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ application: app }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Nəzarətçi agent sorğusu uğursuz oldu.');
          }
          supResult = data.result;
        }

        const escalate = Boolean(supResult.escalatedToAnalyst || hasSecurity);

        updateApplication(appId, (prev) => ({
          ...prev,
          supervisorCheck: {
            checkedAt: nowFormatted(),
            status: escalate ? 'İnsan yoxlaması tələb olunur' : 'Aktiv',
            consistencyPassed: Boolean(supResult.consistencyPassed) && !hasSecurity,
            policyViolationDetected: Boolean(supResult.policyViolationDetected || hasSecurity),
            missingSourcesDetected: supResult.missingSourcesDetected || missingSources,
            contradictionsDetected: supResult.contradictionsDetected || [],
            securityIssuesDetected: supResult.securityIssuesDetected || [],
            escalatedToAnalyst: escalate,
            escalationNote: supResult.escalationNote,
            summary: supResult.summary,
          },
          currentStep: escalate ? 'supervisor_check' : 'analyst_review',
          currentStepLabel: escalate
            ? '7. Nəzarətçi yoxlaması (Eskalasiya)'
            : '8. Kredit analitiki rəyi',
          responsibleAgent: escalate ? 'Nəzarətçi agent' : 'Kredit analitiki',
        }));

        updateAgentStat(
          'sup',
          {
            status: escalate ? 'İnsan yoxlaması tələb olunur' : 'Aktiv',
            lastResultSummary: `${appId}: ${supResult.summary}`,
          },
          { completed: 1, escalations: escalate ? 1 : 0 }
        );

        addAuditLog(
          appId,
          'Nəzarətçi agent',
          'Agentlərarası uyğunluq və siyasət auditi',
          escalate ? 'Eskalasiya' : 'Uğurlu',
          supResult.summary
        );

        showToast(
          escalate ? 'warning' : 'success',
          escalate
            ? `${appId}: Nəzarətçi agent kritik məqam aşkarladı və Kredit analitikinə eskalasiya etdi.`
            : `${appId}: Nəzarətçi yoxlaması uğurla keçdi. Kredit analitiki mərhələsinə ötürüldü.`
        );
        return !escalate;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Nəzarətçi agent xətası.';
        setAiError(msg);
        updateAgentStat('sup', { status: 'Aktiv', lastResultSummary: `Xəta: ${msg}` }, { errors: 1 });
        addAuditLog(appId, 'Nəzarətçi agent', 'Gemini AI audit xətası', 'Xəbərdarlıq', msg);
        showToast('error', msg);
        return false;
      } finally {
        setProcessingAppId(null);
        setProcessingStage(null);
      }
    },
    [addAuditLog, applications, checkEmergencyStopGuard, showToast, updateAgentStat, updateApplication]
  );

  const runFullPipeline = useCallback(
    async (appId: string, useOfflineDemoRule = false) => {
      if (checkEmergencyStopGuard()) return;
      const docOk = await runDocumentAgent(appId, useOfflineDemoRule);
      if (!docOk) return;

      // Small microtask delay so state commits cleanly; pass directly via state or re-run sequentially
      // Note: because state updates in React batch, let's wait briefly for state commit before reading
      await new Promise((r) => setTimeout(r, 120));
      const riskOk = await runRiskAgent(appId, useOfflineDemoRule);
      if (!riskOk) return;

      await new Promise((r) => setTimeout(r, 120));
      const memoOk = await runMemorandumAgent(appId, useOfflineDemoRule);
      if (!memoOk) return;

      await new Promise((r) => setTimeout(r, 120));
      await runSupervisorAgent(appId, useOfflineDemoRule);
    },
    [checkEmergencyStopGuard, runDocumentAgent, runMemorandumAgent, runRiskAgent, runSupervisorAgent]
  );

  const uploadDocumentsToApplication = useCallback(
    async (
      appId: string,
      docs: LoanDocument[],
      via: 'İlkin müraciət' | 'Müştəri SMS cavabı' | 'Əlavə yükləmə',
      customerReplyText?: string
    ) => {
      const app = applications.find((a) => a.id === appId);
      if (!app) return;

      const ts = nowFormatted();
      const newSmsEntries: SmsMessage[] = [];

      if (via === 'Müştəri SMS cavabı') {
        newSmsEntries.push({
          id: `sms-in-${Date.now()}`,
          applicationId: appId,
          direction: 'Gələn',
          language: app.preferredSmsLang,
          templateType: 'Müştəri cavabı',
          recipientPhone: app.applicantPhone,
          body:
            customerReplyText?.trim() ||
            `Tələb olunan əlavə sənədlər yükləndi: ${docs.map((d) => d.fileName).join(', ')}`,
          aiDisclosed: false,
          timestamp: ts,
          deliveryStatus: 'Qəbul edildi',
          attachedDocumentNames: docs.map((d) => d.fileName),
        });

        newSmsEntries.push({
          id: `sms-ack-${Date.now() + 1}`,
          applicationId: appId,
          direction: 'Gedən',
          language: app.preferredSmsLang,
          templateType: 'Əlavə sənəd təsdiqi',
          recipientPhone: app.applicantPhone,
          body: buildApprovedSmsTemplate({
            language: app.preferredSmsLang,
            templateType: 'Əlavə sənəd təsdiqi',
            applicationId: appId,
            applicantName: app.applicantName,
            companyName: app.companyName,
            requestedAmountAzn: app.requestedAmountAzn,
          }),
          aiDisclosed: true,
          timestamp: ts,
          deliveryStatus: 'Çatdırıldı',
        });
      }

      updateApplication(appId, (prev) => {
        // Replace blurry invoice if new readable invoice uploaded, and append new docs
        const filteredExisting = prev.documents.filter(
          (existing) =>
            !(
              existing.readability === 'Oxunmur / Bulanlıq' &&
              docs.some((nd) => nd.category === existing.category)
            )
        );
        return {
          ...prev,
          documents: [...filteredExisting, ...docs],
          smsHistory: [...prev.smsHistory, ...newSmsEntries],
          currentStep: 'document_analysis',
          currentStepLabel: '3. Sənəd təhlili (Yenidən yoxlama)',
          responsibleAgent: 'Sənəd agenti',
        };
      });

      updateAgentStat(
        'comm',
        { lastResultSummary: `${appId}: Əlavə sənədlər qəbul edildi və Sənəd agentinə ötürüldü.` },
        { completed: 1 }
      );

      addAuditLog(
        appId,
        via === 'Müştəri SMS cavabı' ? 'Müştəri ilə kommunikasiya agenti' : 'İstifadəçi',
        'Əlavə sənədlər əlavə edildi və yönləndirildi',
        'Uğurlu',
        `Yüklənən fayllar: ${docs.map((d) => d.fileName).join(', ')}. Sənəd agentinə təkrar emal üçün göndərildi.`
      );

      showToast('success', `${appId}: Əlavə sənədlər Sənəd agentinə yönləndirildi.`);
    },
    [addAuditLog, applications, showToast, updateAgentStat, updateApplication]
  );

  const sendSimulatedSms = useCallback(
    async (
      appId: string,
      templateType: SmsTemplateKind,
      language: SmsLanguage,
      customBody?: string,
      useGemini = false
    ) => {
      if (useGemini && checkEmergencyStopGuard()) return;
      const app = applications.find((a) => a.id === appId);
      if (!app) return;

      // Critical business rule: NEVER send final approval/rejection SMS before LOS human decision!
      if (
        (templateType === 'Kredit təsdiqi SMS' || templateType === 'Kredit imtina SMS') &&
        !app.losRecord
      ) {
        const msg =
          'QADAĞANDIR: Səlahiyyətli Kredit Komitəsi qərarı LOS sistemində qeydə alınmadan yekun kredit qərarı SMS-i göndərilə bilməz!';
        setAiError(msg);
        addAuditLog(appId, 'Müştəri ilə kommunikasiya agenti', 'Vaxtından əvvəl SMS cəhdi bloklandı', 'Bloklandı', msg);
        showToast('error', msg);
        return;
      }

      if (customBody && containsAzerbaijaniAlphabet(customBody)) {
        const msg =
          'QADAĞANDIR: SMS mətnində Azərbaycan dili əlifbası simvolları (ə, ğ, ı, İ, ö, ş, ü, ç) olduğu üçün mesaj göndərilmədi.';
        setAiError(msg);
        addAuditLog(appId, 'Müştəri ilə kommunikasiya agenti', 'Azərbaycan əlifbası səbəbilə SMS bloklandı', 'Bloklandı', msg);
        showToast('error', msg);
        return;
      }

      if (customBody && customBody.length > MAX_SMS_LENGTH) {
        const msg = `QADAĞANDIR: SMS mətni maksimum ${MAX_SMS_LENGTH} simvol ola bilər (cari: ${customBody.length}).`;
        setAiError(msg);
        addAuditLog(appId, 'Müştəri ilə kommunikasiya agenti', 'Simvol limiti səbəbilə SMS bloklandı', 'Bloklandı', msg);
        showToast('error', msg);
        return;
      }

      let body = customBody?.trim() || '';
      if (!body && useGemini) {
        setProcessingAppId(appId);
        setProcessingStage('Kommunikasiya agenti SMS mətnini hazırlayır...');
        try {
          const res = await fetch('/api/agents/sms-generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              applicationId: app.id,
              applicantName: app.applicantName,
              companyName: app.companyName,
              language,
              templateType,
              missingDocuments: app.documentReport?.missingDocuments || [],
              unreadableDocuments: app.documentReport?.unreadableDocuments || [],
              decision: app.finalDecision !== 'Gözləyir' ? app.finalDecision : undefined,
              requestedAmountAzn: app.requestedAmountAzn,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'SMS yaratma xətası');
          body = data.body;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'SMS AI xətası.';
          setAiError(msg);
          showToast('error', msg);
          setProcessingAppId(null);
          setProcessingStage(null);
          return;
        } finally {
          setProcessingAppId(null);
          setProcessingStage(null);
        }
      }

      if (!body) {
        body = buildApprovedSmsTemplate({
          language,
          templateType,
          applicationId: app.id,
          applicantName: app.applicantName,
          companyName: app.companyName,
          requestedAmountAzn: app.requestedAmountAzn,
          missingDocuments: app.documentReport?.missingDocuments,
          unreadableDocuments: app.documentReport?.unreadableDocuments,
          decisionExplanation: app.losRecord?.explanation,
        });
      }

      if (containsAzerbaijaniAlphabet(body)) {
        const msg =
          'QADAĞANDIR: SMS mətnində Azərbaycan dili əlifbası simvolları (ə, ğ, ı, İ, ö, ş, ü, ç) olduğu üçün mesaj göndərilmədi.';
        setAiError(msg);
        addAuditLog(appId, 'Müştəri ilə kommunikasiya agenti', 'Azərbaycan əlifbası səbəbilə SMS bloklandı', 'Bloklandı', msg);
        showToast('error', msg);
        return;
      }

      if (body.length > MAX_SMS_LENGTH) {
        const msg = `QADAĞANDIR: SMS mətni maksimum ${MAX_SMS_LENGTH} simvol ola bilər (cari: ${body.length}).`;
        setAiError(msg);
        addAuditLog(appId, 'Müştəri ilə kommunikasiya agenti', 'Simvol limiti səbəbilə SMS bloklandı', 'Bloklandı', msg);
        showToast('error', msg);
        return;
      }

      const sms: SmsMessage = {
        id: `sms-${Date.now()}`,
        applicationId: app.id,
        direction: 'Gedən',
        language,
        templateType,
        recipientPhone: app.applicantPhone,
        body,
        aiDisclosed: true,
        timestamp: nowFormatted(),
        deliveryStatus: 'Çatdırıldı',
      };

      const isFinalDecisionSms =
        templateType === 'Kredit təsdiqi SMS' || templateType === 'Kredit imtina SMS';

      updateApplication(appId, (prev) => ({
        ...prev,
        smsHistory: [...prev.smsHistory, sms],
        currentStep: isFinalDecisionSms ? 'completed' : prev.currentStep,
        currentStepLabel: isFinalDecisionSms ? '12. Proses tamamlandı' : prev.currentStepLabel,
        responsibleAgent: isFinalDecisionSms ? 'Tamamlandı' : prev.responsibleAgent,
      }));

      updateAgentStat('comm', { lastResultSummary: `${appId}: "${templateType}" (${language}) SMS göndərildi.` }, { completed: 1 });
      addAuditLog(
        appId,
        'Müştəri ilə kommunikasiya agenti',
        `Simulyasiya SMS göndərildi (${language})`,
        'Uğurlu',
        `Növ: ${templateType} · Alıcı: ${app.applicantPhone}`
      );
      showToast('success', `${appId}: Simulyasiya olunmuş ${language} SMS çatdırıldı.`);
    },
    [addAuditLog, applications, checkEmergencyStopGuard, showToast, updateAgentStat, updateApplication]
  );

  const approveDocumentException = useCallback(
    (appId: string, analystName: string, reason: string) => {
      updateApplication(appId, (prev) => {
        if (!prev.documentReport) return prev;
        return {
          ...prev,
          documentStatus: 'İstisna təsdiqlənib',
          documentReport: {
            ...prev.documentReport,
            overallStatus: 'İstisna təsdiqlənib',
            humanExceptionApproved: {
              approvedBy: analystName,
              approvedAt: nowFormatted(),
              reason,
            },
          },
          currentStep: 'risk_analysis',
          currentStepLabel: '5. Risk qiymətləndirməsi (İstisna ilə)',
          responsibleAgent: 'Risk agenti',
        };
      });
      addAuditLog(
        appId,
        `Kredit analitiki (${analystName})`,
        'Natamam sənəd üzrə istisna təsdiqi',
        'İnsan qərarı',
        `Səbəb: ${reason}. Risk agentinə keçid açıldı.`
      );
      showToast('success', `${appId}: Sənəd istisnası qeydə alındı. Risk agenti işə salına bilər.`);
    },
    [addAuditLog, showToast, updateApplication]
  );

  const resolveSupervisorEscalation = useCallback(
    (appId: string, analystName: string, actionTaken: string, allowContinue: boolean) => {
      updateApplication(appId, (prev) => ({
        ...prev,
        supervisorCheck: prev.supervisorCheck
          ? {
              ...prev.supervisorCheck,
              status: allowContinue ? 'Aktiv' : 'Dayandırılıb',
              escalatedToAnalyst: false,
              analystResolution: {
                resolvedBy: analystName,
                resolvedAt: nowFormatted(),
                actionTaken,
              },
            }
          : null,
        documentStatus: allowContinue ? 'İstisna təsdiqlənib' : prev.documentStatus,
        riskStatus: allowContinue ? 'Gözləyir' : 'Dayandırılıb',
        currentStep: allowContinue ? 'risk_analysis' : 'committee_decision',
        currentStepLabel: allowContinue
          ? '5. Risk qiymətləndirməsi (Analitik icazəsi ilə)'
          : '9. Kredit komitəsi qərarı (Təhlükəsizlik eskalasiyası)',
        responsibleAgent: allowContinue ? 'Risk agenti' : 'Kredit komitəsi',
      }));
      updateAgentStat('sup', { status: 'Aktiv', lastResultSummary: `${appId}: Analitik (${analystName}) tərəfindən həll edildi.` });
      addAuditLog(
        appId,
        `Kredit analitiki (${analystName})`,
        'Nəzarətçi eskalasiyasının həlli',
        'İnsan qərarı',
        `${actionTaken} · Qərar: ${allowContinue ? 'Risk mərhələsinə davam' : 'Birbaşa Komitəyə imtina/baxış üçün göndərildi'}`
      );
      showToast('success', `${appId}: Eskalasiya insan qərarı ilə həll edildi.`);
    },
    [addAuditLog, showToast, updateAgentStat, updateApplication]
  );

  const saveAnalystCorrections = useCallback(
    (
      appId: string,
      analystName: string,
      edits: {
        editedExecutiveSummary: string;
        editedFinancialCommentary: string;
        editedRiskCommentary: string;
        correctionNotes: string;
      },
      submitToCommittee: boolean
    ) => {
      updateApplication(appId, (prev) => {
        if (!prev.memorandum) return prev;
        return {
          ...prev,
          memorandum: {
            ...prev.memorandum,
            humanCorrections: {
              editedBy: analystName,
              editedAt: nowFormatted(),
              editedExecutiveSummary: edits.editedExecutiveSummary,
              editedFinancialCommentary: edits.editedFinancialCommentary,
              editedRiskCommentary: edits.editedRiskCommentary,
              correctionNotes: edits.correctionNotes,
              submittedToCommittee: submitToCommittee,
            },
          },
          currentStep: submitToCommittee ? 'committee_decision' : prev.currentStep,
          currentStepLabel: submitToCommittee ? '9. Kredit komitəsi qərarı' : prev.currentStepLabel,
          responsibleAgent: submitToCommittee ? 'Kredit komitəsi' : 'Kredit analitiki',
        };
      });

      addAuditLog(
        appId,
        `Kredit analitiki (${analystName})`,
        submitToCommittee ? 'Memorandum təsdiqləndi və Komitəyə göndərildi' : 'Memorandum düzəlişləri yadda saxlanıldı',
        'İnsan qərarı',
        edits.correctionNotes || 'AI ilkin layihəsi qorunaraq insan düzəlişləri ayrıca qeyd edildi.'
      );

      showToast(
        'success',
        submitToCommittee
          ? `${appId}: Müraciət Kredit Komitəsinə təqdim edildi.`
          : `${appId}: Analitik düzəlişləri AI layihəsindən ayrı olaraq yadda saxlanıldı.`
      );
    },
    [addAuditLog, showToast, updateApplication]
  );

  const recordCommitteeDecision = useCallback(
    (
      appId: string,
      committeeMember: string,
      decision: 'Təsdiq' | 'İmtina',
      explanation: string
    ) => {
      const app = applications.find((a) => a.id === appId);
      if (!app) return;

      const ts = nowFormatted();
      const losRef = `XB-LOS-${Math.floor(100000 + Math.random() * 899999)}`;

      const templateType: SmsTemplateKind =
        decision === 'Təsdiq' ? 'Kredit təsdiqi SMS' : 'Kredit imtina SMS';

      const decisionSms: SmsMessage = {
        id: `sms-dec-${Date.now()}`,
        applicationId: app.id,
        direction: 'Gedən',
        language: app.preferredSmsLang,
        templateType,
        recipientPhone: app.applicantPhone,
        body: buildApprovedSmsTemplate({
          language: app.preferredSmsLang,
          templateType,
          applicationId: app.id,
          applicantName: app.applicantName,
          companyName: app.companyName,
          requestedAmountAzn: app.requestedAmountAzn,
          decisionExplanation: explanation,
        }),
        aiDisclosed: true,
        timestamp: ts,
        deliveryStatus: 'Çatdırıldı',
      };

      updateApplication(appId, (prev) => ({
        ...prev,
        finalDecision: decision,
        losRecord: {
          losReferenceId: losRef,
          recordedAt: ts,
          recordedBy: committeeMember,
          decision,
          explanation,
          approvedAmountAzn: decision === 'Təsdiq' ? prev.requestedAmountAzn : undefined,
          termMonths: decision === 'Təsdiq' ? prev.termMonths : undefined,
        },
        smsHistory: [...prev.smsHistory, decisionSms],
        currentStep: 'completed',
        currentStepLabel: '12. Proses tamamlandı',
        responsibleAgent: 'Tamamlandı',
      }));

      updateAgentStat(
        'comm',
        { lastResultSummary: `${appId}: LOS qərarından (${decision}) sonra yekun SMS göndərildi.` },
        { completed: 1 }
      );

      addAuditLog(
        appId,
        `Kredit komitəsi (${committeeMember})`,
        `Yekun insan qərarı: ${decision} (LOS: ${losRef})`,
        'İnsan qərarı',
        `İzah: ${explanation}`
      );
      addAuditLog(
        appId,
        'Müştəri ilə kommunikasiya agenti',
        `Yekun qərar SMS-i göndərildi (${app.preferredSmsLang})`,
        'Uğurlu',
        `LOS qeydiyyatı (${losRef}) təsdiqləndikdən sonra ${decision} SMS-i müştəriyə çatdırıldı.`
      );

      showToast(
        decision === 'Təsdiq' ? 'success' : 'warning',
        `${appId}: "${decision}" qərarı LOS (${losRef}) sistemində qeydə alındı və müştəriyə yekun SMS göndərildi.`
      );
    },
    [addAuditLog, applications, showToast, updateAgentStat, updateApplication]
  );

  const selectedApp =
    applications.find((a) => a.id === selectedAppId) || applications[0];

  return (
    <LoanSystemContext.Provider
      value={{
        activeNav,
        setActiveNav,
        applications,
        selectedAppId,
        setSelectedAppId,
        selectedApp,
        agentMonitoring,
        auditLogs,
        emergencyStop,
        emergencyStopReason,
        emergencyStopAt,
        geminiHealth,
        processingAppId,
        processingStage,
        aiError,
        clearAiError,
        toastMessage,
        dismissToast,
        activateEmergencyStop,
        resumeFromEmergencyStop,
        resetAllScenarios,
        resetSingleScenario,
        createNewApplication,
        uploadDocumentsToApplication,
        runDocumentAgent,
        runRiskAgent,
        runMemorandumAgent,
        runSupervisorAgent,
        runFullPipeline,
        sendSimulatedSms,
        approveDocumentException,
        resolveSupervisorEscalation,
        saveAnalystCorrections,
        recordCommitteeDecision,
      }}
    >
      {children}
    </LoanSystemContext.Provider>
  );
};

export function useLoanSystem(): LoanSystemContextValue {
  const ctx = useContext(LoanSystemContext);
  if (!ctx) throw new Error('useLoanSystem must be used inside LoanSystemProvider');
  return ctx;
}
