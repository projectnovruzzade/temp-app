import { DocumentCategory } from '../types/loan';

export type SmsTemplateKind =
  | 'Qəbul bildirişi'
  | 'Natamam sənəd tələbi'
  | 'Əlavə sənəd təsdiqi'
  | 'Kredit təsdiqi SMS'
  | 'Kredit imtina SMS';

export type SmsLanguage = 'EN' | 'RU';

export const MAX_SMS_LENGTH = 150;

export const AZERBAIJANI_ALPHABET_REGEX = /[əƏğĞıİöÖşŞüÜçÇ]/;

export function containsAzerbaijaniAlphabet(text: string): boolean {
  return AZERBAIJANI_ALPHABET_REGEX.test(text);
}

export function getDetectedAzerbaijaniChars(text: string): string[] {
  const matches = text.match(/[əƏğĞıİöÖşŞüÜçÇ]/g);
  return matches ? Array.from(new Set(matches)) : [];
}

const AZ_TO_LATIN_MAP: Record<string, string> = {
  ə: 'a',
  Ə: 'A',
  ğ: 'gh',
  Ğ: 'Gh',
  ı: 'i',
  İ: 'I',
  ö: 'o',
  Ö: 'O',
  ş: 'sh',
  Ş: 'Sh',
  ü: 'u',
  Ü: 'U',
  ç: 'ch',
  Ç: 'Ch',
};

function sanitizeAzCharsForSms(text: string): string {
  return text.replace(/[əƏğĞıİöÖşŞüÜçÇ]/g, (ch) => AZ_TO_LATIN_MAP[ch] ?? ch);
}

function fitWithinSmsLimit(mainBody: string, aiTag: string): string {
  const full = `${mainBody} ${aiTag}`.trim();
  if (full.length <= MAX_SMS_LENGTH) return full;
  const availableForBody = Math.max(0, MAX_SMS_LENGTH - aiTag.length - 4);
  if (availableForBody === 0) return full.slice(0, MAX_SMS_LENGTH);
  return `${mainBody.slice(0, availableForBody).trimEnd()}... ${aiTag}`;
}

const CATEGORY_EN: Record<DocumentCategory, string> = {
  'Bank çıxarışı': 'Bank statement',
  'Vergi bəyannaməsi': 'Tax decl.',
  Müqavilə: 'Contract',
  'Qaimə-faktura': 'Invoice',
  'Təsis sənədləri': 'Founding docs',
  Digər: 'Other doc',
};

const CATEGORY_RU: Record<DocumentCategory, string> = {
  'Bank çıxarışı': 'Выписка',
  'Vergi bəyannaməsi': 'Налог. декл.',
  Müqavilə: 'Договор',
  'Qaimə-faktura': 'Счет-фактура',
  'Təsis sənədləri': 'Учред. док.',
  Digər: 'Другое',
};

interface TemplateParams {
  language: SmsLanguage | 'AZ';
  templateType: SmsTemplateKind;
  applicationId: string;
  applicantName: string;
  companyName: string;
  requestedAmountAzn: number;
  missingDocuments?: DocumentCategory[];
  unreadableDocuments?: string[];
  decisionExplanation?: string;
}

export function buildApprovedSmsTemplate(params: TemplateParams): string {
  const {
    language,
    templateType,
    applicationId,
    applicantName,
    requestedAmountAzn,
    missingDocuments = [],
    unreadableDocuments = [],
    decisionExplanation,
  } = params;

  const formattedAmount = requestedAmountAzn.toLocaleString('en-US');
  const safeName = sanitizeAzCharsForSms(applicantName);
  const safeExplanation = decisionExplanation ? sanitizeAzCharsForSms(decisionExplanation) : '';

  if (language === 'RU') {
    const aiTag = '[ИИ-агент Хазри Банк]';
    switch (templateType) {
      case 'Qəbul bildirişi':
        return fitWithinSmsLimit(
          `Ув. ${safeName}, заявка ${applicationId} (${formattedAmount} AZN) принята.`,
          aiTag
        );
      case 'Natamam sənəd tələbi': {
        const missingList = [
          ...missingDocuments.map((d) => CATEGORY_RU[d] || sanitizeAzCharsForSms(d)),
          ...unreadableDocuments.map((d) => sanitizeAzCharsForSms(d)),
        ].join(', ');
        return fitWithinSmsLimit(
          `Ув. ${safeName}, по ${applicationId} нужны док.: ${missingList || 'фин. документы'}.`,
          aiTag
        );
      }
      case 'Əlavə sənəd təsdiqi':
        return fitWithinSmsLimit(
          `Ув. ${safeName}, доп. документы по ${applicationId} приняты на проверку.`,
          aiTag
        );
      case 'Kredit təsdiqi SMS':
        return fitWithinSmsLimit(
          `Ув. ${safeName}, заявка ${applicationId} (${formattedAmount} AZN) ОДОБРЕНА.${safeExplanation ? ` ${safeExplanation}` : ''}`,
          aiTag
        );
      case 'Kredit imtina SMS':
        return fitWithinSmsLimit(
          `Ув. ${safeName}, по заявке ${applicationId} ОТКАЗ Комитета.${safeExplanation ? ` ${safeExplanation}` : ''}`,
          aiTag
        );
    }
  }

  // English templates (<= 150 chars)
  const aiTag = '[Khazri Bank AI Agent]';
  switch (templateType) {
    case 'Qəbul bildirişi':
      return fitWithinSmsLimit(
        `Dear ${safeName}, loan app ${applicationId} (${formattedAmount} AZN) received.`,
        aiTag
      );
    case 'Natamam sənəd tələbi': {
      const missingList = [
        ...missingDocuments.map((d) => CATEGORY_EN[d] || sanitizeAzCharsForSms(d)),
        ...unreadableDocuments.map((d) => sanitizeAzCharsForSms(d)),
      ].join(', ');
      return fitWithinSmsLimit(
        `Dear ${safeName}, ${applicationId} requires docs: ${missingList || 'financial docs'}.`,
        aiTag
      );
    }
    case 'Əlavə sənəd təsdiqi':
      return fitWithinSmsLimit(
        `Dear ${safeName}, extra docs for ${applicationId} received for review.`,
        aiTag
      );
    case 'Kredit təsdiqi SMS':
      return fitWithinSmsLimit(
        `Dear ${safeName}, loan ${applicationId} (${formattedAmount} AZN) APPROVED.${safeExplanation ? ` ${safeExplanation}` : ''}`,
        aiTag
      );
    case 'Kredit imtina SMS':
      return fitWithinSmsLimit(
        `Dear ${safeName}, loan ${applicationId} DECLINED by Committee.${safeExplanation ? ` ${safeExplanation}` : ''}`,
        aiTag
      );
  }
}
