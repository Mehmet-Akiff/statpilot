import { ShieldCheck, Sparkles, Globe, Crown } from 'lucide-react';
import type { Language, LicenseState } from '../types.ts';

interface HeaderProps {
  lang: Language;
  license: LicenseState;
  onToggleLang: () => void;
  onOpenCheckout: () => void;
}

export function Header({ lang, license, onToggleLang, onOpenCheckout }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur no-print">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 font-bold text-emerald-400 shadow-sm">
            SP
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-slate-900">StatPilot</span>
              <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex">
                <ShieldCheck className="h-3 w-3" />
                {lang === 'tr' ? '%100 Tarayıcı İçi · KVKK Güvenli' : '100% Local · Zero Upload'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {lang === 'tr'
                ? 'Tez, Anket & Veri Analizi → APA 7 Word & Excel Raporu'
                : 'Survey & Thesis Statistics → APA 7 Word & Excel Report'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-slate-500" />
            {lang === 'tr' ? 'EN' : 'TR'}
          </button>

          <button
            type="button"
            onClick={onOpenCheckout}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold shadow-sm transition cursor-pointer ${
              license.isPro
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-900 text-white hover:bg-emerald-600'
            }`}
          >
            {license.isPro ? (
              <>
                <Crown className="h-3.5 w-3.5" />
                {lang === 'tr' ? 'PRO Aktif' : 'PRO Active'}
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                {lang === 'tr' ? 'Pro Aç · 299 TL' : 'Unlock Pro · $14'}
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
