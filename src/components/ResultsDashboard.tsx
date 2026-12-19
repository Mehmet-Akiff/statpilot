import { useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  Download,
  Lock,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  MessageCircle,
} from 'lucide-react';
import { formatP, generateApaReport } from '../lib/apaReport.ts';
import {
  exportApaWordDoc,
  exportDescriptiveCsv,
  exportExcelWorkbook,
} from '../lib/exporters.ts';
import { PAYMENT_CONFIG } from '../config/payment.ts';
import type { FullAnalysisResult, Language, LicenseState } from '../types.ts';

interface ResultsDashboardProps {
  analysis: FullAnalysisResult;
  lang: Language;
  license: LicenseState;
  onReset: () => void;
  onOpenCheckout: () => void;
}

export function ResultsDashboard({
  analysis,
  lang,
  license,
  onReset,
  onOpenCheckout,
}: ResultsDashboardProps) {
  const [copiedAll, setCopiedAll] = useState(false);
  const apaSections = generateApaReport(analysis, lang);
  const isPro = license.isPro;

  const handleCopyApa = async () => {
    const text = apaSections
      .map((s) => `${s.title}\n${s.paragraphs.join('\n\n')}`)
      .join('\n\n---\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const expertWaText =
    lang === 'tr'
      ? `Merhaba Mehmet Akif, "${analysis.datasetName}" (N=${analysis.rowCount}) veri setim için uzman düzeyde detaylı analiz ve APA 7 rapor teslimi (1.500 TL) hakkında görüşmek istiyorum.`
      : `Hi Mehmet Akif, I'd like expert full analysis & APA 7 report delivery ($59) for my dataset "${analysis.datasetName}" (N=${analysis.rowCount}).`;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Summary Header Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
              N = {analysis.rowCount}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {analysis.columnCount} {lang === 'tr' ? 'Değişken' : 'Variables'}
            </span>
            {analysis.reliability && (
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200">
                Cronbach α = {analysis.reliability.alpha.toFixed(3)}
              </span>
            )}
          </div>
          <h2 className="mt-2 text-lg font-extrabold text-slate-900 sm:text-xl">
            {analysis.datasetName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => exportDescriptiveCsv(analysis, lang)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {lang === 'tr' ? 'Özet CSV (Ücretsiz)' : 'Summary CSV (Free)'}
          </button>

          <button
            type="button"
            onClick={() => (isPro ? exportApaWordDoc(analysis, lang) : onOpenCheckout())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-600 cursor-pointer"
          >
            {isPro ? <FileText className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5 text-amber-300" />}
            {lang === 'tr' ? 'APA 7 Word (.doc)' : 'APA 7 Word (.doc)'}
          </button>

          <button
            type="button"
            onClick={() => (isPro ? exportExcelWorkbook(analysis, lang) : onOpenCheckout())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
          >
            {isPro ? <FileSpreadsheet className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5 text-emerald-100" />}
            {lang === 'tr' ? '6 Sayfalı Excel (.xlsx)' : '6-Sheet Excel (.xlsx)'}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {lang === 'tr' ? 'Yeni Dosya' : 'New File'}
          </button>
        </div>
      </div>

      {/* Table 1: Descriptives & Normality (FREE) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'tr'
                ? 'Tablo 1. Tanımlayıcı İstatistikler ve Normallik Kontrolü (Ücretsiz)'
                : 'Table 1. Descriptive Statistics & Normality Assessment (Free)'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'tr'
                ? 'Çarpıklık ve basıklık değerleri ±1.50 eşiğine göre değerlendirilmiştir (Tabachnick & Fidell, 2013).'
                : 'Skewness and kurtosis evaluated against ±1.50 normality threshold (Tabachnick & Fidell, 2013).'}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="apa-table">
            <thead>
              <tr>
                <th>{lang === 'tr' ? 'Değişken' : 'Variable'}</th>
                <th><i>n</i></th>
                <th><i>M</i></th>
                <th><i>SD</i></th>
                <th><i>Mdn</i></th>
                <th>IQR</th>
                <th>Min–Max</th>
                <th>{lang === 'tr' ? 'Çarpıklık' : 'Skew'}</th>
                <th>{lang === 'tr' ? 'Basıklık' : 'Kurt'}</th>
                <th>{lang === 'tr' ? 'Dağılım' : 'Normality'}</th>
              </tr>
            </thead>
            <tbody>
              {analysis.descriptives.map((d) => (
                <tr key={d.column}>
                  <td className="font-medium text-slate-900">{d.column}</td>
                  <td>{d.n}</td>
                  <td>{d.mean.toFixed(2)}</td>
                  <td>{d.sd.toFixed(2)}</td>
                  <td>{d.median.toFixed(2)}</td>
                  <td>{d.iqr.toFixed(2)}</td>
                  <td className="whitespace-nowrap">
                    {d.min.toFixed(1)}–{d.max.toFixed(1)}
                  </td>
                  <td>{d.skewness.toFixed(2)}</td>
                  <td>{d.kurtosis.toFixed(2)}</td>
                  <td>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        d.isNormal
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {d.isNormal
                        ? lang === 'tr'
                          ? 'Normal'
                          : 'Normal'
                        : lang === 'tr'
                          ? 'Non-Parametrik'
                          : 'Non-Parametric'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Free Preview + Pro-Unlocked APA Commentary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'tr'
                ? 'Tez / Makale İçin Kopyala-Yapıştır APA 7 Akademik Yorumları'
                : 'Copy-Ready APA 7 Academic Commentary'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'tr'
                ? `${apaSections.length} bölüm otomatik yazıldı — doğrudan Word belgenize yapıştırabilirsiniz.`
                : `${apaSections.length} sections drafted automatically for direct manuscript paste.`}
            </p>
          </div>
          {isPro && (
            <button
              type="button"
              onClick={handleCopyApa}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer no-print"
            >
              {copiedAll ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedAll
                ? lang === 'tr'
                  ? 'Kopyalandı!'
                  : 'Copied!'
                : lang === 'tr'
                  ? 'Tüm Yorumları Kopyala'
                  : 'Copy All Commentary'}
            </button>
          )}
        </div>

        <div className="space-y-4">
          {apaSections.map((sec) => {
            const locked = !isPro && !sec.isFreePreview;
            return (
              <div key={sec.id} className="relative rounded-xl border border-slate-100 bg-slate-50 p-4">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-800">
                  {locked && <Lock className="h-3.5 w-3.5 text-amber-600" />}
                  {sec.title}
                </h4>
                <div className={`mt-2 space-y-2 text-sm leading-relaxed text-slate-700 ${locked ? 'select-none blur-[5px]' : ''}`}>
                  {sec.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
                {locked && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/30">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold text-white shadow">
                      <Lock className="h-3 w-3 text-amber-300" />
                      {lang === 'tr' ? 'PRO ile Açılır' : 'Unlock with Pro'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!isPro && (
          <div className="mt-5 flex flex-col items-center justify-between gap-4 rounded-xl bg-gradient-to-r from-slate-900 to-slate-800 p-5 text-white sm:flex-row no-print">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                {lang === 'tr' ? 'Tek Seferlik Ömür Boyu Lisans' : 'One-Time Lifetime License'}
              </div>
              <h4 className="mt-1 text-base font-extrabold">
                {lang === 'tr'
                  ? `Tüm Test Tablolarını, APA 7 Word (.doc) & Excel (.xlsx) Çıktılarını Aç — ${PAYMENT_CONFIG.trPriceLabel}`
                  : `Unlock Every Test Table, APA 7 Word (.doc) & 6-Sheet Excel (.xlsx) — ${PAYMENT_CONFIG.globalPriceLabel}`}
              </h4>
              <p className="mt-0.5 text-xs text-slate-300">
                {lang === 'tr'
                  ? 'SPSS aylık lisanslarına veya günlerce süren analiz bekleme sürelerine son.'
                  : 'No recurring subscription. Instant offline activation with your personal license key.'}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenCheckout}
                className="rounded-lg bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-emerald-400 cursor-pointer"
              >
                {lang === 'tr' ? `Pro Lisans Al (${PAYMENT_CONFIG.trPriceLabel})` : `Unlock Pro (${PAYMENT_CONFIG.globalPriceLabel})`}
              </button>
              <a
                href={`https://wa.me/${PAYMENT_CONFIG.whatsappPhone}?text=${encodeURIComponent(expertWaText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-700"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                {lang === 'tr' ? `Uzmana Yaptır (${PAYMENT_CONFIG.trExpertPriceLabel})` : `Expert Delivery (${PAYMENT_CONFIG.globalExpertPriceLabel})`}
              </a>
            </div>
          </div>
        )}
      </section>

      {/* Full Hypothesis Test Tables (Visible when Pro, summarized preview when Free) */}
      {(analysis.twoGroupTests.length > 0 || analysis.multiGroupTests.length > 0 || analysis.correlations.length > 0) && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Two-Group Table */}
          {analysis.twoGroupTests.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'tr'
                  ? 'İki Grup Testleri (Welch t / Mann-Whitney U)'
                  : 'Two-Group Tests (Welch t / Mann-Whitney U)'}
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="apa-table">
                  <thead>
                    <tr>
                      <th>{lang === 'tr' ? 'Bağımlı (Grup)' : 'DV (Group)'}</th>
                      <th>{lang === 'tr' ? 'Test' : 'Test'}</th>
                      <th><i>p</i></th>
                      <th>{lang === 'tr' ? 'Etki' : 'Effect'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.twoGroupTests.map((t, i) => (
                      <tr key={i} className={!isPro && i >= 1 ? 'blur-[4px] select-none' : ''}>
                        <td className="font-medium">{t.dependentVar} ({t.groupVar})</td>
                        <td>
                          {t.recommendedTest === 'welchT'
                            ? `t(${t.welchT.df.toFixed(1)}) = ${t.welchT.t.toFixed(2)}`
                            : `U = ${t.mannWhitney.u.toFixed(1)}`}
                        </td>
                        <td className={(t.recommendedTest === 'welchT' ? t.welchT.significant : t.mannWhitney.significant) ? 'font-bold text-emerald-700' : ''}>
                          {formatP(t.recommendedTest === 'welchT' ? t.welchT.p : t.mannWhitney.p)}
                        </td>
                        <td>
                          {t.recommendedTest === 'welchT'
                            ? `d = ${t.welchT.cohensD.toFixed(2)}`
                            : `r = ${t.mannWhitney.rankBiserialR.toFixed(2)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Correlations Table */}
          {analysis.correlations.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">
                {lang === 'tr'
                  ? 'Korelasyon Analizleri (Pearson r / Spearman ρ)'
                  : 'Correlations (Pearson r / Spearman ρ)'}
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="apa-table">
                  <thead>
                    <tr>
                      <th>{lang === 'tr' ? 'Değişken Çifti' : 'Variable Pair'}</th>
                      <th><i>r / ρ</i></th>
                      <th><i>p</i></th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.correlations.slice(0, 6).map((c, i) => (
                      <tr key={i} className={!isPro && i >= 1 ? 'blur-[4px] select-none' : ''}>
                        <td className="font-medium">
                          {c.varX} × {c.varY}
                        </td>
                        <td>
                          {c.recommendedTest === 'pearson'
                            ? `r = ${c.pearsonR.toFixed(3)}`
                            : `ρ = ${c.spearmanRho.toFixed(3)}`}
                        </td>
                        <td className={c.significant ? 'font-bold text-emerald-700' : ''}>
                          {formatP(c.recommendedTest === 'pearson' ? c.pearsonP : c.spearmanP)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
