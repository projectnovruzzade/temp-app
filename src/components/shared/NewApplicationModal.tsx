import React, { useState } from 'react';
import { Upload, X, FileText, Plus } from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { DocumentCategory, LoanDocument } from '../../types/loan';

interface NewApplicationModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (newId: string) => void;
}

export const NewApplicationModal: React.FC<NewApplicationModalProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const { createNewApplication } = useLoanSystem();

  const [companyName, setCompanyName] = useState('Qafqaz İstehsalat Qrup MMC');
  const [voen, setVoen] = useState('1903345121');
  const [applicantName, setApplicantName] = useState('Kamal Rzayev');
  const [applicantPhone, setApplicantPhone] = useState('+994 50 444 19 20');
  const [preferredSmsLang, setPreferredSmsLang] = useState<'EN' | 'RU'>('EN');
  const [foundersText, setFoundersText] = useState('Kamal Rzayev (80%), Leyla Rzayeva (20%)');
  const [guarantorsText, setGuarantorsText] = useState('Kamal Rzayev (Fərdi zaminlik)');
  const [requestedAmountAzn, setRequestedAmountAzn] = useState('180000');
  const [termMonths, setTermMonths] = useState('36');
  const [purpose, setPurpose] = useState('İstehsal xətti üçün yeni qablaşdırma avadanlığı alışı');
  const [proposedCollateral, setProposedCollateral] = useState(
    'Bakı ş., Binəqədi r. istehsal sahəsi (270,000 AZN)'
  );
  const [uploadedDocs, setUploadedDocs] = useState<LoanDocument[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory>('Bank çıxarışı');

  if (!open) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
        id: `doc-new-${Date.now()}-${i}`,
        fileName: file.name,
        mimeType: file.type || 'application/pdf',
        fileSizeKb: Math.max(12, Math.round(file.size / 1024)),
        pageCount: 1,
        uploadedAt: 'İndi',
        uploadedVia: 'İlkin müraciət',
        category: selectedCategory,
        readability: 'Yoxlanılmayıb',
        completeness: 'Yoxlanılmayıb',
        confidenceLabel: 'Orta',
        contentPreview: `İstifadəçi tərəfindən yüklənmiş sintetik/real fayl: ${file.name} (${Math.round(file.size / 1024)} KB)`,
        base64Data,
      });
    }
    setUploadedDocs((prev) => [...prev, ...newDocs]);
    e.target.value = '';
  };

  const addSyntheticSamplePackage = () => {
    const samples: LoanDocument[] = [
      {
        id: `doc-syn-1-${Date.now()}`,
        fileName: `${companyName.split(' ')[0]}_Bank_Cixarisi.pdf`,
        mimeType: 'application/pdf',
        fileSizeKb: 640,
        pageCount: 10,
        uploadedAt: 'İndi',
        uploadedVia: 'İlkin müraciət',
        category: 'Bank çıxarışı',
        readability: 'Yoxlanılmayıb',
        completeness: 'Yoxlanılmayıb',
        confidenceLabel: 'Yüksək',
        contentPreview: `SƏHİFƏ 1: ${companyName} (VÖEN: ${voen}). SƏHİFƏ 9: 12 aylıq kredit dövriyyəsi: 1,050,000 AZN. SƏHİFƏ 10: Mövcud kredit borcu: 65,000 AZN.`,
      },
      {
        id: `doc-syn-2-${Date.now()}`,
        fileName: `${companyName.split(' ')[0]}_Vergi_2025.pdf`,
        mimeType: 'application/pdf',
        fileSizeKb: 380,
        pageCount: 4,
        uploadedAt: 'İndi',
        uploadedVia: 'İlkin müraciət',
        category: 'Vergi bəyannaməsi',
        readability: 'Yoxlanılmayıb',
        completeness: 'Yoxlanılmayıb',
        confidenceLabel: 'Yüksək',
        contentPreview: `SƏHİFƏ 1: Vergi Bəyannaməsi 2025, VÖEN: ${voen}. SƏHİFƏ 2: Bəyan edilmiş dövriyyə: 990,000 AZN. Xalis mənfəət: 145,000 AZN.`,
      },
      {
        id: `doc-syn-3-${Date.now()}`,
        fileName: `Avadanliq_Muqavilesi.pdf`,
        mimeType: 'application/pdf',
        fileSizeKb: 410,
        pageCount: 5,
        uploadedAt: 'İndi',
        uploadedVia: 'İlkin müraciət',
        category: 'Müqavilə',
        readability: 'Yoxlanılmayıb',
        completeness: 'Yoxlanılmayıb',
        confidenceLabel: 'Yüksək',
        contentPreview: `SƏHİFƏ 1: Avadanlıq alqı-satqı müqaviləsi. Alıcı: ${companyName}. SƏHİFƏ 3: Müqavilə məbləği: ${Number(requestedAmountAzn || 180000).toLocaleString('az-AZ')} AZN.`,
      },
      {
        id: `doc-syn-4-${Date.now()}`,
        fileName: `Qaime_Faktura_2026.png`,
        mimeType: 'image/png',
        fileSizeKb: 290,
        pageCount: 1,
        uploadedAt: 'İndi',
        uploadedVia: 'İlkin müraciət',
        category: 'Qaimə-faktura',
        readability: 'Yoxlanılmayıb',
        completeness: 'Yoxlanılmayıb',
        confidenceLabel: 'Yüksək',
        contentPreview: `SƏHİFƏ 1: Elektron Qaimə-Faktura. Alıcı: ${companyName}. Məbləğ: ${Number(requestedAmountAzn || 180000).toLocaleString('az-AZ')} AZN.`,
      },
    ];
    setUploadedDocs(samples);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !voen.trim() || uploadedDocs.length === 0) return;
    const newId = createNewApplication({
      companyName: companyName.trim(),
      voen: voen.trim(),
      applicantName: applicantName.trim(),
      applicantPhone: applicantPhone.trim(),
      preferredSmsLang,
      founders: foundersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      guarantors: guarantorsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      requestedAmountAzn: Number(requestedAmountAzn) || 100000,
      termMonths: Number(termMonths) || 24,
      purpose: purpose.trim(),
      proposedCollateral: proposedCollateral.trim(),
      documents: uploadedDocs,
    });
    onCreated?.(newId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#111827] border border-slate-700 rounded-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-white">Yeni KOB Kredit Müraciəti</h2>
            <p className="text-xs text-slate-400">
              Kommunikasiya agenti müraciəti qeydə alıb unikal ID verəcək və Sənəd agentinə ötürəcək.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            aria-label="Bağla"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Şirkət adı</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">VÖEN</label>
              <input
                type="text"
                required
                value={voen}
                onChange={(e) => setVoen(e.target.value)}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Müraciətçi / Direktor</label>
              <input
                type="text"
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Telefon (SMS)</label>
                <input
                  type="text"
                  required
                  value={applicantPhone}
                  onChange={(e) => setApplicantPhone(e.target.value)}
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#3B82F6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">SMS dili</label>
                <select
                  value={preferredSmsLang}
                  onChange={(e) => setPreferredSmsLang(e.target.value as 'EN' | 'RU')}
                  className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-white focus:outline-none focus:border-[#3B82F6]"
                >
                  <option value="EN">EN</option>
                  <option value="RU">RU</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Kredit məbləği (AZN)</label>
              <input
                type="number"
                required
                min={5000}
                value={requestedAmountAzn}
                onChange={(e) => setRequestedAmountAzn(e.target.value)}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Müddət (ay)</label>
              <input
                type="number"
                required
                min={3}
                max={120}
                value={termMonths}
                onChange={(e) => setTermMonths(e.target.value)}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Təsisçilər (vergüllə)</label>
              <input
                type="text"
                value={foundersText}
                onChange={(e) => setFoundersText(e.target.value)}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Zaminlər (vergüllə)</label>
              <input
                type="text"
                value={guarantorsText}
                onChange={(e) => setGuarantorsText(e.target.value)}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Kredit məqsədi</label>
              <input
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Təklif edilən girov</label>
              <input
                type="text"
                value={proposedCollateral}
                onChange={(e) => setProposedCollateral(e.target.value)}
                className="w-full bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-medium text-white">Sənəd əlavə edin (PDF, JPG, PNG)</div>
              <button
                type="button"
                onClick={addSyntheticSamplePackage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/40 hover:bg-[#D4AF37]/25"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Sintetik 4-lü sənəd paketi əlavə et</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as DocumentCategory)}
                className="bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
              >
                <option value="Bank çıxarışı">Bank çıxarışı</option>
                <option value="Vergi bəyannaməsi">Vergi bəyannaməsi</option>
                <option value="Müqavilə">Müqavilə</option>
                <option value="Qaimə-faktura">Qaimə-faktura</option>
                <option value="Digər">Digər</option>
              </select>
              <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-slate-600 bg-[#0B1120]/60 text-xs text-slate-300 hover:border-[#3B82F6] cursor-pointer">
                <Upload className="w-4 h-4 text-[#3B82F6]" />
                <span>Fayl seçin (PDF, JPG, PNG)</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {uploadedDocs.length > 0 && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {uploadedDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-800 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-[#3B82F6] shrink-0" />
                      <span className="text-slate-200 truncate">{doc.fileName}</span>
                      <span className="text-slate-500">· {doc.category}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setUploadedDocs((prev) => prev.filter((x) => x.id !== doc.id))
                      }
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-300 hover:text-white rounded-lg border border-slate-700"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              disabled={uploadedDocs.length === 0}
              className="px-5 py-2 text-sm font-medium text-white bg-[#3B82F6] hover:bg-blue-600 disabled:opacity-40 rounded-lg"
            >
              Müraciəti qeydə al və Sənəd agentinə göndər
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
