import { jsPDF } from 'jspdf';
import { LoanApplication } from '../types/loan';

/**
 * Exports a Credit Memorandum & 1-Page Executive Summary as a real PDF file.
 * Uses high-DPI HTML5 Canvas rendering so Azerbaijani Unicode characters
 * (ə, ş, ğ, ç, ö, ü, ı, İ, Ə, Ş, Ğ, Ç, Ö, Ü) render crisply without glyph loss.
 */
export function exportMemorandumToPdf(app: LoanApplication): void {
  if (!app.memorandum) return;

  const memo = app.memorandum;
  const edits = memo.humanCorrections;
  const execSummary = edits?.editedExecutiveSummary?.trim() || memo.onePageExecutiveSummary;
  const riskCommentary = edits?.editedRiskCommentary?.trim() || memo.riskAndInconsistenciesSection;
  const financialCommentary = edits?.editedFinancialCommentary?.trim() || '';

  const pageWidthPx = 1240; // ~A4 at 150dpi
  const pageHeightPx = 1754;
  const margin = 80;
  const contentWidth = pageWidthPx - margin * 2;

  const pages: HTMLCanvasElement[] = [];

  const createPage = (): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; y: number } => {
    const canvas = document.createElement('canvas');
    canvas.width = pageWidthPx;
    canvas.height = pageHeightPx;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageWidthPx, pageHeightPx);

    // Top bank header bar
    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, pageWidthPx, 110);

    ctx.fillStyle = '#D4AF37';
    ctx.fillRect(0, 110, pageWidthPx, 4);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px "Manrope", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('XƏZRİ BANK · KOB KREDİT MEMORANDUMU', margin, 56);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `Müraciət ID: ${app.id}  |  Şirkət: ${app.companyName}  |  VÖEN: ${app.voen}`,
      margin,
      88
    );

    pages.push(canvas);
    return { canvas, ctx, y: 165 };
  };

  let current = createPage();

  const ensureSpace = (needed: number) => {
    if (current.y + needed > pageHeightPx - 90) {
      current = createPage();
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(60);
    current.ctx.fillStyle = '#1E293B';
    current.ctx.font = 'bold 22px "Manrope", sans-serif';
    current.ctx.fillText(title, margin, current.y);
    current.y += 10;
    current.ctx.strokeStyle = '#CBD5E1';
    current.ctx.lineWidth = 1.5;
    current.ctx.beginPath();
    current.ctx.moveTo(margin, current.y);
    current.ctx.lineTo(pageWidthPx - margin, current.y);
    current.ctx.stroke();
    current.y += 28;
  };

  const drawWrappedText = (text: string, fontSize = 18, color = '#1E293B', bold = false) => {
    current.ctx.fillStyle = color;
    current.ctx.font = `${bold ? 'bold ' : ''}${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const paragraphs = text.split('\n');
    const lineHeight = fontSize * 1.48;

    for (const para of paragraphs) {
      const words = para.split(' ');
      let line = '';
      for (const word of words) {
        const testLine = line ? `${line} ${word}` : word;
        if (current.ctx.measureText(testLine).width > contentWidth) {
          ensureSpace(lineHeight + 6);
          current.ctx.fillStyle = color;
          current.ctx.font = `${bold ? 'bold ' : ''}${fontSize}px "Plus Jakarta Sans", sans-serif`;
          current.ctx.fillText(line, margin, current.y);
          current.y += lineHeight;
          line = word;
        } else {
          line = testLine;
        }
      }
      if (line) {
        ensureSpace(lineHeight + 6);
        current.ctx.fillStyle = color;
        current.ctx.font = `${bold ? 'bold ' : ''}${fontSize}px "Plus Jakarta Sans", sans-serif`;
        current.ctx.fillText(line, margin, current.y);
        current.y += lineHeight;
      }
      current.y += 6;
    }
  };

  // Draft notice banner
  current.ctx.fillStyle = '#FEF3C7';
  current.ctx.fillRect(margin, current.y - 22, contentWidth, 44);
  current.ctx.fillStyle = '#92400E';
  current.ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
  current.ctx.fillText(
    'QEYD: Bu sənəd Kredit Komitəsi və Analitiki üçün ilkin layihədir — AI təkbaşına qərar vermir.',
    margin + 16,
    current.y + 6
  );
  current.y += 50;

  drawSectionTitle('1. Kredit Komitəsi üçün 1 Səhifəlik İcraedici Xülasə');
  drawWrappedText(execSummary, 18, '#0F172A');

  drawSectionTitle('2. Kreditin Strukturu və Şirkət Məlumatı');
  drawWrappedText(
    `Şirkət: ${app.companyName} (VÖEN: ${app.voen}) · Müraciətçi: ${app.applicantName}\n` +
      `Tələb olunan məbləğ: ${app.requestedAmountAzn.toLocaleString('az-AZ')} AZN · Müddət: ${app.termMonths} ay\n` +
      `Məqsəd: ${app.purpose}\n` +
      `Təklif edilən girov: ${app.proposedCollateral}\n` +
      `${memo.companyOverview}`,
    17,
    '#334155'
  );

  drawSectionTitle('3. Maliyyə Göstəriciləri və Mənbə İstinadları');
  for (const item of memo.financialHighlights) {
    drawWrappedText(`• ${item.metric}: ${item.value}  [Mənbə: ${item.sourceReference}]`, 17, '#1E293B');
  }
  if (financialCommentary) {
    drawWrappedText(`Kredit analitikinin maliyyə qeydi: ${financialCommentary}`, 17, '#1D4ED8', true);
  }

  drawSectionTitle('4. Müəyyən Edilmiş Risklər və Uyğunsuzluqlar');
  drawWrappedText(riskCommentary, 17, '#1E293B');

  drawSectionTitle('5. AI-ın əmin olmadığı məqamlar');
  for (const u of memo.aiUncertainties) {
    drawWrappedText(`• ${u}`, 17, '#991B1B');
  }

  if (edits) {
    drawSectionTitle('6. Kredit Analitikinin Düzəlişləri və Rəyi');
    drawWrappedText(
      `Düzəliş edən: ${edits.editedBy} (${edits.editedAt})\nQeydlər: ${edits.correctionNotes || 'Əlavə qeyd yoxdur'}`,
      17,
      '#1E40AF'
    );
  }

  drawSectionTitle('Yekun Status (LOS)');
  drawWrappedText(
    `İnsan qərarı: ${app.finalDecision}${
      app.losRecord ? ` · LOS Ref: ${app.losRecord.losReferenceId} · İzah: ${app.losRecord.explanation}` : ' (Kredit Komitəsinin qərarı gözlənilir)'
    }`,
    17,
    '#0F172A',
    true
  );

  // Add footers to all pages
  pages.forEach((canvas, idx) => {
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#64748B';
    ctx.font = '14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `Xəzri Bank · Sintetik Demo / AI Dəstəkli Kredit Memorandumu · Səhifə ${idx + 1} / ${pages.length}`,
      margin,
      pageHeightPx - 36
    );
  });

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [pageWidthPx, pageHeightPx] });
  pages.forEach((canvas, idx) => {
    if (idx > 0) pdf.addPage([pageWidthPx, pageHeightPx], 'portrait');
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 0, 0, pageWidthPx, pageHeightPx);
  });

  pdf.save(`Xezri_Bank_Memorandum_${app.id}.pdf`);
}
