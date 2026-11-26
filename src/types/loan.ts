export type NavSection =
  | 'dashboard'
  | 'applications'
  | 'communication-agent'
  | 'document-agent'
  | 'risk-agent'
  | 'memorandum-agent'
  | 'supervisor-agent'
  | 'credit-analyst'
  | 'credit-committee'
  | 'audit-monitoring';

export type WorkflowStepKey =
  | 'intake'
  | 'communication_forward'
  | 'document_analysis'
  | 'document_gate'
  | 'risk_analysis'
  | 'memorandum_draft'
  | 'supervisor_check'
  | 'analyst_review'
  | 'committee_decision'
  | 'los_recorded'
  | 'decision_sms'
  | 'completed';

export type DocumentCategory =
  | 'Bank çıxarışı'
  | 'Vergi bəyannaməsi'
  | 'Müqavilə'
  | 'Qaimə-faktura'
  | 'Təsis sənədləri'
  | 'Digər';

export type AgentStatus =
  | 'Aktiv'
  | 'Yoxlanılır'
  | 'Dayandırılıb'
  | 'İnsan yoxlaması tələb olunur';

export type DocumentStatus =
  | 'Gözləyir'
  | 'Yoxlanılır'
  | 'Tam və oxunaqlıdır'
  | 'Natamam / Oxunmur'
  | 'Təhlükəsizlik xəbərdarlığı'
  | 'İstisna təsdiqlənib';

export type RiskStatus =
  | 'Gözləyir'
  | 'Yoxlanılır'
  | 'Aşağı risk'
  | 'Orta risk'
  | 'Yüksək risk'
  | 'Dayandırılıb';

export type FinalDecision = 'Gözləyir' | 'Təsdiq' | 'İmtina';

export interface LoanDocument {
  id: string;
  fileName: string;
  mimeType: string;
  fileSizeKb: number;
  pageCount: number;
  uploadedAt: string;
  uploadedVia: 'İlkin müraciət' | 'Müştəri SMS cavabı' | 'Əlavə yükləmə';
  category: DocumentCategory;
  readability: 'Oxunaqlıdır' | 'Oxunmur / Bulanlıq' | 'Yoxlanılmayıb';
  completeness: 'Tam' | 'Natamam' | 'Yoxlanılmayıb';
  confidenceLabel: 'Yüksək' | 'Orta' | 'Aşağı';
  /** Synthetic text content or extracted OCR preview for Gemini & inspection */
  contentPreview: string;
  /** Optional base64 payload for real uploaded PDF/JPG/PNG files */
  base64Data?: string;
  aiSummary?: string;
  suspiciousInstructionDetected?: boolean;
  suspiciousInstructionDetail?: string;
}

export interface ExtractedFigure {
  id: string;
  label: string;
  value: string;
  numericValue?: number;
  currency?: string;
  sourceDocument: string;
  pageNumber: number;
  verifiedByAI: boolean;
  note?: string;
}

export interface DocumentAnalysisReport {
  analyzedAt: string;
  analysisMode: 'Gemini AI' | 'Sintetik / Təhlil xülasəsi';
  overallStatus: DocumentStatus;
  companyInfo: {
    companyName: string;
    voen: string;
    legalAddress: string;
    director: string;
    founders: string[];
    guarantors: string[];
  };
  missingDocuments: DocumentCategory[];
  unreadableDocuments: string[];
  conflictingFindings: string[];
  extractedFigures: ExtractedFigure[];
  declaredTurnover: number | null;
  bankStatementTurnover: number | null;
  annualRevenue: number | null;
  existingLoansTotal: number | null;
  existingLoansSummary: string;
  securityAlerts: {
    detected: boolean;
    documentName: string;
    pageNumber: number;
    excerpt: string;
    severity: 'Kritik' | 'Yüksək' | 'Orta';
    explanation: string;
  }[];
  summary: string;
  humanExceptionApproved?: {
    approvedBy: string;
    approvedAt: string;
    reason: string;
  };
}

export interface SmsMessage {
  id: string;
  applicationId: string;
  direction: 'Gələn' | 'Gedən';
  language: 'EN' | 'RU' | 'AZ';
  templateType:
    | 'Qəbul bildirişi'
    | 'Natamam sənəd tələbi'
    | 'Əlavə sənəd təsdiqi'
    | 'Kredit təsdiqi SMS'
    | 'Kredit imtina SMS'
    | 'Müştəri cavabı';
  recipientPhone: string;
  body: string;
  aiDisclosed: boolean;
  timestamp: string;
  deliveryStatus: 'Çatdırıldı' | 'Gözləyir' | 'Qəbul edildi' | 'Bloklanıb';
  attachedDocumentNames?: string[];
}

export interface RiskFlag {
  id: string;
  title: string;
  severity: 'Kritik' | 'Yüksək' | 'Orta' | 'Məlumat';
  category:
    | 'Dövriyyə uyğunsuzluğu'
    | 'Kredit bürosu (AKB)'
    | 'Daxili qara siyahı'
    | 'Maliyyə və nağd pul axını'
    | 'Təsisçi və zamin'
    | 'Məlumat çatışmazlığı';
  explanation: string;
  sourceReference: string;
}

export interface CreditBureauRecord {
  found: boolean;
  bureauName: string;
  checkedAt: string;
  activeLoansCount: number;
  totalDebtBalanceAzn: number;
  maxDaysPastDue: number;
  historicalDefaults: number;
  scoreBand: string;
  notes: string;
}

export interface BlacklistCheckRecord {
  checkedAt: string;
  matchFound: boolean;
  matchedEntity?: string;
  matchReason?: string;
  severity?: 'Kritik' | 'Xəbərdarlıq';
}

export interface RiskAnalysisReport {
  analyzedAt: string;
  analysisMode: 'Gemini AI' | 'Sintetik / Qayda əsaslı';
  overallRisk: RiskStatus;
  declaredTurnoverAzn: number | null;
  bankTurnoverAzn: number | null;
  turnoverDiscrepancyPercent: number | null;
  discrepancyRuleTriggered: boolean; // > 30%
  cashFlowAssessment: string;
  debtServiceCoverageNote: string;
  applicantAndFoundersAnalysis: string;
  guarantorsAnalysis: string;
  unavailableDataNotices: string[];
  creditBureau: CreditBureauRecord;
  blacklistCheck: BlacklistCheckRecord;
  redFlags: RiskFlag[];
  executiveRiskNote: string;
}

export interface CreditMemorandum {
  generatedAt: string;
  analysisMode: 'Gemini AI' | 'Sintetik / Struktur şablon';
  isDraftForHumanReview: true;
  onePageExecutiveSummary: string;
  companyOverview: string;
  loanStructure: {
    requestedAmountAzn: number;
    termMonths: number;
    purpose: string;
    proposedCollateral: string;
  };
  financialHighlights: {
    metric: string;
    value: string;
    sourceReference: string;
  }[];
  riskAndInconsistenciesSection: string;
  aiUncertainties: string[]; // "AI-ın əmin olmadığı məqamlar"
  recommendationDraft: string;
  // Separate storage for original AI output vs human corrections
  humanCorrections?: {
    editedBy: string;
    editedAt: string;
    editedExecutiveSummary: string;
    editedFinancialCommentary: string;
    editedRiskCommentary: string;
    correctionNotes: string;
    submittedToCommittee: boolean;
  };
}

export interface SupervisorCheckResult {
  checkedAt: string;
  status: AgentStatus;
  consistencyPassed: boolean;
  policyViolationDetected: boolean;
  missingSourcesDetected: string[];
  contradictionsDetected: string[];
  securityIssuesDetected: string[];
  escalatedToAnalyst: boolean;
  escalationNote?: string;
  analystResolution?: {
    resolvedBy: string;
    resolvedAt: string;
    actionTaken: string;
  };
  summary: string;
}

export interface LosRecord {
  losReferenceId: string;
  recordedAt: string;
  recordedBy: string;
  decision: 'Təsdiq' | 'İmtina';
  explanation: string;
  approvedAmountAzn?: number;
  termMonths?: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  applicationId: string;
  agentOrActor: string;
  action: string;
  outcome: 'Uğurlu' | 'Xəbərdarlıq' | 'Bloklandı' | 'Eskalasiya' | 'İnsan qərarı';
  details: string;
}

export interface LoanApplication {
  id: string;
  scenarioTag?: 'Tam' | 'Natamam' | 'Riskli' | 'Təhlükəsizlik' | 'Yeni';
  companyName: string;
  voen: string;
  applicantName: string;
  applicantPhone: string;
  preferredSmsLang: 'EN' | 'RU';
  founders: string[];
  guarantors: string[];
  requestedAmountAzn: number;
  termMonths: number;
  purpose: string;
  proposedCollateral: string;
  submittedAt: string;
  currentStep: WorkflowStepKey;
  currentStepLabel: string;
  documentStatus: DocumentStatus;
  riskStatus: RiskStatus;
  responsibleAgent: string;
  finalDecision: FinalDecision;
  documents: LoanDocument[];
  documentReport: DocumentAnalysisReport | null;
  riskReport: RiskAnalysisReport | null;
  memorandum: CreditMemorandum | null;
  supervisorCheck: SupervisorCheckResult | null;
  smsHistory: SmsMessage[];
  losRecord: LosRecord | null;
}

export interface AgentMonitoringState {
  agentId: 'comm' | 'doc' | 'risk' | 'memo' | 'sup';
  name: string;
  roleTitle: string;
  status: AgentStatus;
  modelName: string;
  promptVersion: string;
  completedTasks: number;
  errorsCount: number;
  escalationsCount: number;
  lastRunAt: string;
  lastResultSummary: string;
}
