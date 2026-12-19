import { useState } from 'react';
import {
  X,
  Check,
  Sparkles,
  ExternalLink,
  KeyRound,
  MessageCircle,
  Mail,
  Loader2,
  LogOut,
  Crown,
} from 'lucide-react';
import { PAYMENT_CONFIG } from '../config/payment.ts';
import { verifyAndActivateLicense } from '../lib/license.ts';
import type { Language, LicenseState } from '../types.ts';

interface CheckoutModalProps {
  open: boolean;
  lang: Language;
  license: LicenseState;
  onClose: () => void;
  onActivated: (state: LicenseState) => void;
  onDeactivate: () => void;
}

export function CheckoutModal({
  open,
  lang,
  license,
  onClose,
  onActivated,
  onDeactivate,
}: CheckoutModalProps) {
  const [keyInput, setKeyInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!open) return null;

  const liveCheckoutUrl =
    lang === 'tr' ? PAYMENT_CONFIG.trCheckoutUrl : PAYMENT_CONFIG.globalCheckoutUrl;
  const priceLabel = lang === 'tr' ? PAYMENT_CONFIG.trPriceLabel : PAYMENT_CONFIG.globalPriceLabel;
  const expertPriceLabel =
    lang === 'tr' ? PAYMENT_CONFIG.trExpertPriceLabel : PAYMENT_CONFIG.globalExpertPriceLabel;

  const proOrderWaText =
    lang === 'tr'
      ? `Merhaba Mehmet Akif, StatPilot Pro Sınırsız Lisans (${PAYMENT_CONFIG.trPriceLabel}) satın almak istiyorum. IBAN veya kart ödeme linkini iletebilir misiniz?`
      : `Hi Mehmet Akif, I would like to purchase a StatPilot Pro Lifetime License (${PAYMENT_CONFIG.globalPriceLabel}). Please share the payment link for instant key delivery.`;

  const expertWaText =
    lang === 'tr'
      ? `Merhaba Mehmet Akif, tez/anket/proje veri analizim için aynı gün anahtar teslim uzman hizmeti (${PAYMENT_CONFIG.trExpertPriceLabel}) hakkında bilgi almak istiyorum.`
      : `Hi Mehmet Akif, I would like to book same-day expert statistical analysis & APA 7 report delivery (${PAYMENT_CONFIG.globalExpertPriceLabel}).`;

  const mailSubject =
    lang === 'tr'
      ? 'StatPilot Pro Lisans Siparişi (299 TL)'
      : 'StatPilot Pro Lifetime License Order ($14)';

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    const res = await verifyAndActivateLicense(keyInput);
    setLoading(false);
    if (res.ok && res.state) {
      setSuccessMsg(
        lang === 'tr'
          ? 'StatPilot Pro lisansınız doğrulandı ve açıldı! Tüm Word/Excel çıktıları ve APA 7 yorumları aktif.'
          : 'StatPilot Pro license verified and unlocked! All Word/Excel exports and APA 7 reports are active.'
      );
      setKeyInput('');
      onActivated(res.state);
    } else {
      setError(res.error ?? 'Lisans doğrulanamadı.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between bg-slate-900 px-6 py-5 text-white">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'tr' ? 'Tek Seferlik Ödeme · Ömür Boyu Kullanım' : 'One-Time Payment · Lifetime Access'}
            </div>
            <h2 className="mt-2 text-xl font-extrabold">
              {lang === 'tr' ? 'StatPilot Pro & Uzman Analiz' : 'StatPilot Pro & Expert Delivery'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Two Tiers */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Self-Serve Pro */}
            <div className="flex flex-col justify-between rounded-xl border-2 border-emerald-500 bg-emerald-50/40 p-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                    {lang === 'tr' ? 'Sınırsız Pro Lisans' : 'Lifetime Pro'}
                  </span>
                  <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {lang === 'tr' ? 'EN HIZLI' : 'INSTANT'}
                  </span>
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">{priceLabel}</div>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-600" /> {lang === 'tr' ? 'Sınırsız veri seti analizi (çevrimdışı)' : 'Unlimited offline dataset analyses'}</li>
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-600" /> {lang === 'tr' ? 'APA 7 Word (.doc) raporu (TR & EN)' : 'APA 7 Word (.doc) report (TR & EN)'}</li>
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-600" /> {lang === 'tr' ? '6 sayfalı detaylı Excel (.xlsx)' : '6-sheet detailed Excel (.xlsx)'}</li>
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-600" /> {lang === 'tr' ? 'Tüm test tabloları ve kopyala-yapıştır yorumlar' : 'All hypothesis tests & copy-ready prose'}</li>
                </ul>
              </div>

              {!license.isPro && (
                <div className="mt-4 space-y-2">
                  {liveCheckoutUrl ? (
                    <a
                      href={liveCheckoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                    >
                      {lang === 'tr' ? `Kart ile Hemen Al (${priceLabel})` : `Buy Now (${priceLabel})`}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <>
                      <a
                        href={`https://wa.me/${PAYMENT_CONFIG.whatsappPhone}?text=${encodeURIComponent(proOrderWaText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-4 w-4" />
                        {lang === 'tr' ? 'WhatsApp ile 2 Dk’da Lisans Al' : 'Order via WhatsApp (2-Min Key)'}
                      </a>
                      <a
                        href={`mailto:${PAYMENT_CONFIG.contactEmail}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(proOrderWaText)}`}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {lang === 'tr' ? 'E-posta ile Sipariş Ver' : 'Order via Email'}
                      </a>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Done-For-You Expert Tier */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  {lang === 'tr' ? 'Anahtar Teslim Uzman Analizi' : 'Done-For-You Expert Analysis'}
                </span>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">{expertPriceLabel}</div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {lang === 'tr' ? 'Aynı gün / 24 saatte teslim' : 'Same-day / 24-hour delivery'}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-slate-600" /> {lang === 'tr' ? 'Veri temizleme, kayıp veri ve ters madde kodlama' : 'Data cleaning, reverse-coding & outlier check'}</li>
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-slate-600" /> {lang === 'tr' ? 'Özel SPSS / Python testleri & yayın grafikleri' : 'Custom Python/SPSS modeling & charts'}</li>
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-slate-600" /> {lang === 'tr' ? 'Tam biçimlendirilmiş Word/PDF akademik rapor' : 'Full publication-ready Word/PDF report'}</li>
                  <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-slate-600" /> {lang === 'tr' ? '1 ücretsiz revizyon + StatPilot Pro hediye' : '1 free revision + StatPilot Pro included'}</li>
                </ul>
              </div>
              <a
                href={`https://wa.me/${PAYMENT_CONFIG.whatsappPhone}?text=${encodeURIComponent(expertWaText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
              >
                <MessageCircle className="h-4 w-4 text-emerald-400" />
                {lang === 'tr' ? 'Uzmanla Hemen Görüş' : 'Book Expert Delivery'}
              </a>
            </div>
          </div>

          {/* License Key Input */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            {license.isPro ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-800">
                    <Crown className="h-4 w-4" />
                    {lang === 'tr' ? 'StatPilot Pro Aktif' : 'StatPilot Pro Active'}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {license.email ? `${license.email} · ` : ''}
                    <span className="font-mono text-[11px]">{license.licenseKey?.slice(0, 22)}…</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onDeactivate}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {lang === 'tr' ? 'Lisansı Kaldır' : 'Deactivate'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleActivate} className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                  {lang === 'tr'
                    ? 'Lisans anahtarınız var mı? Buraya yapıştırıp anında açın:'
                    : 'Already have a license key? Paste it below to unlock instantly:'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    placeholder="SP1.eyJlIjoi..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                  />
                  <button
                    type="submit"
                    disabled={loading || !keyInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-50 cursor-pointer"
                  >
                    {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {lang === 'tr' ? 'Aktifleştir' : 'Activate'}
                  </button>
                </div>
              </form>
            )}

            {error && (
              <p className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}
            {successMsg && (
              <p className="mt-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                {successMsg}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
