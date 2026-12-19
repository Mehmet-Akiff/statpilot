import { useRef, useState } from 'react';
import { UploadCloud, FileSpreadsheet, Sparkles, Lock, CheckCircle2, MessageCircle } from 'lucide-react';
import { PAYMENT_CONFIG } from '../config/payment.ts';
import type { Language } from '../types.ts';

interface UploadPanelProps {
  lang: Language;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  loading: boolean;
  error: string | null;
}

export function UploadPanel({ lang, onFileSelected, onLoadSample, loading, error }: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const expertWaText =
    lang === 'tr'
      ? 'Merhaba Mehmet Akif, tez/anket/proje veri analizim için aynı gün anahtar teslim uzman desteği (1.500 TL) almak istiyorum.'
      : 'Hi Mehmet Akif, I would like same-day expert statistical analysis & APA 7 report delivery ($59).';
  const expertWaUrl = `https://wa.me/${PAYMENT_CONFIG.whatsappPhone}?text=${encodeURIComponent(expertWaText)}`;

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
          <Lock className="h-3.5 w-3.5" />
          {lang === 'tr'
            ? 'Verileriniz sunucuya yüklenmez — %100 etik kurul & KVKK uyumlu'
            : 'Zero uploads — 100% browser memory, GDPR & ethics-board safe'}
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          {lang === 'tr' ? (
            <>
              Anket &amp; Tez Excel Dosyanı Bırak,{' '}
              <span className="text-emerald-600">APA 7 İstatistik Raporunu</span> Saniyeler İçinde Al
            </>
          ) : (
            <>
              Drop Your Survey Excel/CSV, Get an{' '}
              <span className="text-emerald-600">APA 7 Statistical Report</span> in Seconds
            </>
          )}
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-600 sm:text-base">
          {lang === 'tr'
            ? 'SPSS kurmadan veya saatlerce tablo çizmeden; normallik kontrolü, Cronbach’s Alpha, Welch t-testi, Mann-Whitney U, ANOVA, Kruskal-Wallis, korelasyon, regresyon ve Türkçe/İngilizce akademik yorumları otomatik üretin.'
            : 'Skip SPSS licenses and manual formatting. Automatically compute normality checks, Cronbach’s Alpha, Welch t-tests, Mann-Whitney U, ANOVA, Kruskal-Wallis, correlations, regression, and copy-ready APA 7 commentary.'}
        </p>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`mt-8 rounded-2xl border-2 border-dashed p-8 text-center transition sm:p-12 ${
          dragging
            ? 'border-emerald-500 bg-emerald-50/70'
            : 'border-slate-300 bg-white shadow-sm hover:border-emerald-400'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelected(file);
            e.target.value = '';
          }}
        />

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <UploadCloud className="h-7 w-7" />
        </div>

        <h2 className="mt-4 text-lg font-bold text-slate-900">
          {lang === 'tr'
            ? 'Excel (.xlsx / .xls) veya CSV anket dosyanızı sürükleyin'
            : 'Drag & drop your Excel (.xlsx / .xls) or CSV dataset'}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {lang === 'tr'
            ? 'Google Forms, Microsoft Forms, SurveyMonkey ve SPSS CSV dışa aktarımları tam desteklenir.'
            : 'Fully supports Google Forms, Microsoft Forms, Qualtrics, and SPSS CSV/Excel exports.'}
        </p>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-60 sm:w-auto cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {loading
              ? lang === 'tr'
                ? 'Analiz ediliyor…'
                : 'Analyzing…'
              : lang === 'tr'
                ? 'Bilgisayardan Dosya Seç'
                : 'Choose File from Device'}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onLoadSample}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-6 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60 sm:w-auto cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {lang === 'tr'
              ? 'Örnek Tez/Anket Verisi Dene (N=120)'
              : 'Try Sample Survey Dataset (N=120)'}
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}
      </div>

      {/* Trust & Feature Row */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            title: lang === 'tr' ? 'Otomatik Test Seçimi' : 'Smart Test Selection',
            desc:
              lang === 'tr'
                ? 'Çarpıklık/basıklık (±1.50) kontrolüne göre t-testi ↔ Mann-Whitney U ve ANOVA ↔ Kruskal-Wallis otomatik önerilir.'
                : 'Automatically recommends Welch t vs. Mann-Whitney U and ANOVA vs. Kruskal-Wallis using skewness/kurtosis (±1.50).',
          },
          {
            title: lang === 'tr' ? 'APA 7 Word & 6 Sayfalı Excel' : 'APA 7 Word & 6-Sheet Excel',
            desc:
              lang === 'tr'
                ? 'Tezinize veya makalenize doğrudan yapıştırabileceğiniz biçimli tablolar ve akademik yorum paragrafları.'
                : 'Copy-ready publication tables and formatted Turkish/English interpretations for immediate thesis submission.',
          },
          {
            title: lang === 'tr' ? 'Vaktiniz Yok mu? Biz Yapalım' : 'Need It Done For You?',
            desc:
              lang === 'tr'
                ? 'Karmaşık tez veya şirket verinizi WhatsApp’tan gönderin; aynı gün tam SPSS/Python + APA 7 rapor teslim edelim.'
                : 'Send your dataset for same-day expert statistical analysis, custom charts, and full academic write-up.',
          },
        ].map((item, idx) => (
          <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              {item.title}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            {idx === 2 && (
              <a
                href={expertWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {lang === 'tr' ? 'Aynı Gün Uzman Analizi (1.500 TL) →' : 'Book Same-Day Expert ($59) →'}
              </a>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
