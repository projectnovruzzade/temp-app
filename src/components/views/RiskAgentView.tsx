import React from 'react';
import {
  AlertTriangle,
  Database,
  Play,
  ShieldAlert,
  Ban,
  Info,
  Lock,
} from 'lucide-react';
import { useLoanSystem } from '../../context/LoanSystemContext';
import { ApplicationContextBar, StatusLabel } from '../shared/StatusHelpers';

export const RiskAgentView: React.FC = () => {
  const {
    selectedApp,
    runRiskAgent,
    runMemorandumAgent,
    emergencyStop,
    processingAppId,
    setActiveNav,
  } = useLoanSystem();

  const risk = selectedApp.riskReport;
  const docReady =
    selectedApp.documentStatus === 'Tam və oxunaqlıdır' ||
    selectedApp.documentStatus === 'İstisna təsdiqlənib';

  return (
    <div className="space-y-6">
      <ApplicationContextBar
        actionArea={
          <>
            <button
              disabled={!docReady || emergencyStop || processingAppId === selectedApp.id}
              onClick={() => runRiskAgent(selectedApp.id, false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-blue-600 text-xs font-medium text-white disabled:opacity-40"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {processingAppId === selectedApp.id
                  ? 'Qiymətləndirilir...'
                  : 'Gemini AI Risk Təhlili Başlat'}
              </span>
            </button>
            <button
              disabled={!docReady || emergencyStop || processingAppId === selectedApp.id}
              onClick={() => runRiskAgent(selectedApp.id, true)}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-[#0B1120] text-xs text-slate-300 hover:text-white disabled:opacity-40"
            >
              Sintetik qayda ilə hesabla
            </button>
          </>
        }
      />

      {!docReady && (
        <div className="p-4 rounded-xl bg-amber-950/35 border border-amber-700/70 flex items-center justify-between gap-4 text-xs text-amber-200">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-sm text-amber-300">
                Risk təhlili gözləmədədir
              </div>
              <p className="mt-0.5">
                Sənəd agentində təsdiqlənmiş tam və oxunaqlı sənəd paketi (və ya analitik istisnası) olmadan Risk agenti işə düşə bilməz.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveNav('document-agent')}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 whitespace-nowrap"
          >
            Sənəd agentinə qayıt
          </button>
        </div>
      )}

      {risk ? (
        <>
          {/* Rule disclaimer */}
          <div className="p-3.5 rounded-xl bg-[#1E293B] border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-[#3B82F6] shrink-0" />
              <span>
                Risk Agenti heç vaxt krediti təsdiq və ya imtina etmir — yalnız risk indikatorlarını və mənbə əsaslı xəbərdarlıqları təqdim edir.
              </span>
            </div>
            <StatusLabel status={risk.overallRisk} />
          </div>

          {/* Turnover Discrepancy (>30% Rule) + Cash Flow */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">
                  Dövriyyə Müqayisəsi (30% Qaydası)
                </h2>
                {risk.discrepancyRuleTriggered && (
                  <span className="text-xs font-semibold text-rose-400">
                    &gt;30% Kənarlaşma!
                  </span>
                )}
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-lg bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400">Bəyan edilən (Vergi)</span>
                  <span className="font-mono tabular-nums font-semibold text-white">
                    {risk.declaredTurnoverAzn !== null
                      ? `${risk.declaredTurnoverAzn.toLocaleString('az-AZ')} AZN`
                      : 'Məlumat yoxdur'}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400">Bank çıxarışı dövriyyəsi</span>
                  <span className="font-mono tabular-nums font-semibold text-white">
                    {risk.bankTurnoverAzn !== null
                      ? `${risk.bankTurnoverAzn.toLocaleString('az-AZ')} AZN`
                      : 'Məlumat yoxdur'}
                  </span>
                </div>
                <div
                  className={`flex items-center justify-between p-3 rounded-lg border ${
                    risk.discrepancyRuleTriggered
                      ? 'bg-rose-950/35 border-rose-700/70'
                      : 'bg-emerald-950/25 border-emerald-800/60'
                  }`}
                >
                  <span className="text-slate-200">Hesablanmış fərq</span>
                  <span
                    className={`font-mono tabular-nums font-bold text-sm ${
                      risk.discrepancyRuleTriggered ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {risk.turnoverDiscrepancyPercent !== null
                      ? `${risk.turnoverDiscrepancyPercent}%`
                      : 'Hesablana bilmir'}
                  </span>
                </div>
              </div>
            </div>

            {/* Synthetic AKB Credit Bureau */}
            <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#3B82F6]" />
                  <span>Kredit Bürosu (Sintetik AKB)</span>
                </h2>
                <span className="text-[11px] font-mono text-slate-400">Demo Məlumat</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-[#0B1120] border border-slate-800">
                  <div className="text-slate-400">Aktiv kreditlər</div>
                  <div className="font-mono tabular-nums text-white font-semibold mt-0.5">
                    {risk.creditBureau.activeLoansCount}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#0B1120] border border-slate-800">
                  <div className="text-slate-400">Ümumi borc qalığı</div>
                  <div className="font-mono tabular-nums text-white font-semibold mt-0.5">
                    {risk.creditBureau.totalDebtBalanceAzn.toLocaleString('az-AZ')} AZN
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#0B1120] border border-slate-800">
                  <div className="text-slate-400">Maks. gecikmə (gün)</div>
                  <div
                    className={`font-mono tabular-nums font-semibold mt-0.5 ${
                      risk.creditBureau.maxDaysPastDue > 30 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {risk.creditBureau.maxDaysPastDue} gün
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#0B1120] border border-slate-800">
                  <div className="text-slate-400">Reytinq qrupu</div>
                  <div className="text-[#D4AF37] font-semibold mt-0.5">
                    {risk.creditBureau.scoreBand}
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{risk.creditBureau.notes}</p>
            </div>

            {/* Synthetic Internal Blacklist */}
            <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Ban className="w-4 h-4 text-[#D4AF37]" />
                  <span>Daxili Qara Siyahı (Sintetik)</span>
                </h2>
                <span className="text-[11px] font-mono text-slate-400">Demo Məlumat</span>
              </div>

              {risk.blacklistCheck.matchFound ? (
                <div className="p-3.5 rounded-lg bg-rose-950/35 border border-rose-700/70 space-y-1.5 text-xs">
                  <div className="font-semibold text-rose-300">
                    Uyğunluq aşkarlandı: {risk.blacklistCheck.matchedEntity}
                  </div>
                  <p className="text-rose-200 leading-relaxed">{risk.blacklistCheck.matchReason}</p>
                </div>
              ) : (
                <div className="p-3.5 rounded-lg bg-emerald-950/25 border border-emerald-800/60 text-xs text-emerald-300">
                  Şirkət, təsisçilər və zaminlər üzrə sintetik daxili qara siyahıda uyğunluq tapılmadı.
                </div>
              )}

              <div className="space-y-1.5 text-xs pt-1">
                <div className="text-slate-400">Təsisçilər: <span className="text-slate-200">{selectedApp.founders.join(', ')}</span></div>
                <div className="text-slate-400">Zaminlər: <span className="text-slate-200">{selectedApp.guarantors.join(', ')}</span></div>
              </div>
            </div>
          </div>

          {/* Financial & People Narrative */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-white">Nağd Pul Axını və Borca Xidmət</h3>
              <p className="text-slate-300 leading-relaxed">{risk.cashFlowAssessment}</p>
              <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 text-[#D4AF37]">
                {risk.debtServiceCoverageNote}
              </div>
              <div className="pt-2 space-y-1.5">
                <div className="font-semibold text-slate-200">Müraciətçi, təsisçilər və zaminlər:</div>
                <p className="text-slate-300">{risk.applicantAndFoundersAnalysis}</p>
                <p className="text-slate-300">{risk.guarantorsAnalysis}</p>
              </div>
            </div>

            {/* Unavailable / Unverified Data */}
            <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-white">
                Mövcud Olmayan / Təsdiqlənməmiş Məlumatlar
              </h3>
              {risk.unavailableDataNotices.length > 0 ? (
                <ul className="space-y-2">
                  {risk.unavailableDataNotices.map((notice, i) => (
                    <li
                      key={i}
                      className="p-3 rounded-lg bg-amber-950/25 border border-amber-800/50 text-amber-200 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{notice}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 text-slate-400">
                  Əsas maliyyə göstəriciləri mənbələrlə təsdiqlənib.
                </div>
              )}

              <div className="pt-2">
                <button
                  disabled={emergencyStop || processingAppId === selectedApp.id}
                  onClick={async () => {
                    const ok = await runMemorandumAgent(selectedApp.id, false);
                    if (ok) setActiveNav('memorandum-agent');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-blue-600 text-xs font-medium text-white disabled:opacity-40"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Memorandum agentinə ötür və layihə hazırla →</span>
                </button>
              </div>
            </div>
          </div>

          {/* Red Flags */}
          <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              Qırmızı Bayraq Xəbərdarlıqları ({risk.redFlags.length})
            </h3>
            {risk.redFlags.length === 0 ? (
              <div className="p-4 rounded-lg bg-emerald-950/25 border border-emerald-800/50 text-xs text-emerald-300">
                Bu müraciət üzrə kritik qırmızı bayraq aşkar edilməyib.
              </div>
            ) : (
              <div className="space-y-2.5">
                {risk.redFlags.map((flag) => (
                  <div
                    key={flag.id}
                    className="p-4 rounded-xl bg-[#0B1120] border border-slate-800 space-y-1.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-white">{flag.title}</span>
                      <span
                        className={`font-medium ${
                          flag.severity === 'Kritik'
                            ? 'text-rose-400'
                            : flag.severity === 'Yüksək'
                              ? 'text-amber-400'
                              : 'text-blue-400'
                        }`}
                      >
                        {flag.severity} · {flag.category}
                      </span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">{flag.explanation}</p>
                    <div className="text-[11px] font-mono text-slate-400">
                      Mənbə: {flag.sourceReference}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        docReady && (
          <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-8 text-center space-y-3">
            <div className="text-sm font-semibold text-white">
              Bu müraciət üçün Risk Agenti hələ işə salınmayıb
            </div>
            <p className="text-xs text-slate-400">
              Sənədlər tamdır. Maliyyə göstəricilərini, AKB və qara siyahını yoxlamaq üçün təhlili başladın.
            </p>
          </div>
        )
      )}
    </div>
  );
};
