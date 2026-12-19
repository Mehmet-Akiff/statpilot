import { useState } from 'react';
import * as XLSX from 'xlsx';
import { Header } from './components/Header.tsx';
import { UploadPanel } from './components/UploadPanel.tsx';
import { ResultsDashboard } from './components/ResultsDashboard.tsx';
import { CheckoutModal } from './components/CheckoutModal.tsx';
import { runFullAutoAnalysis } from './lib/stats.ts';
import { getSampleDataset } from './lib/sampleDatasets.ts';
import { clearLicenseState, loadLicenseState } from './lib/license.ts';
import type { FullAnalysisResult, Language, LicenseState } from './types.ts';

function detectInitialLang(): Language {
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en';
  }
  return 'tr';
}

export default function App() {
  const [lang, setLang] = useState<Language>(detectInitialLang);
  const [license, setLicense] = useState<LicenseState>(() => loadLicenseState());
  const [analysis, setAnalysis] = useState<FullAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const handleFileSelected = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        throw new Error(lang === 'tr' ? 'Dosyada geçerli sayfa bulunamadı.' : 'No sheet found in file.');
      }
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheet], {
        defval: '',
      });
      if (rows.length < 5) {
        throw new Error(
          lang === 'tr'
            ? 'İstatistiksel analiz için en az 5 satır veri gereklidir.'
            : 'At least 5 data rows are required for statistical analysis.'
        );
      }
      const result = runFullAutoAnalysis(rows, file.name);
      setAnalysis(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'tr'
            ? 'Dosya okunamadı. Lütfen geçerli bir .xlsx veya .csv yükleyin.'
            : 'Could not read file. Please upload a valid .xlsx or .csv file.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = () => {
    setError(null);
    const sample = getSampleDataset(lang);
    setAnalysis(runFullAutoAnalysis(sample.rows, sample.title));
  };

  const handleDeactivate = () => {
    clearLicenseState();
    setLicense({ isPro: false, licenseKey: null, activatedAt: null, source: null });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header
        lang={lang}
        license={license}
        onToggleLang={() => setLang((prev) => (prev === 'tr' ? 'en' : 'tr'))}
        onOpenCheckout={() => setCheckoutOpen(true)}
      />

      <main className="flex-1">
        {!analysis ? (
          <UploadPanel
            lang={lang}
            onFileSelected={handleFileSelected}
            onLoadSample={handleLoadSample}
            loading={loading}
            error={error}
          />
        ) : (
          <ResultsDashboard
            analysis={analysis}
            lang={lang}
            license={license}
            onReset={() => setAnalysis(null)}
            onOpenCheckout={() => setCheckoutOpen(true)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 no-print">
        <div className="mx-auto max-w-6xl px-4">
          © 2026 <strong>StatPilot</strong> —{' '}
          {lang === 'tr'
            ? 'Geliştirici: Mehmet Akif Ürey · %100 Tarayıcı İçi (Sıfır Veri Yükleme)'
            : 'Built by Mehmet Akif Ürey · 100% Client-Side (Zero Data Upload)'}
          {' · '}
          <a
            href="https://mehmet-akiff.github.io/vitrin/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-slate-700 hover:text-emerald-600"
          >
            Ürey Dijital
          </a>
        </div>
      </footer>

      <CheckoutModal
        open={checkoutOpen}
        lang={lang}
        license={license}
        onClose={() => setCheckoutOpen(false)}
        onActivated={(state) => setLicense(state)}
        onDeactivate={handleDeactivate}
      />
    </div>
  );
}
