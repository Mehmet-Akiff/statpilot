import { PAYMENT_CONFIG } from '../config/payment.ts';
import type { LicenseState, PaymentConfig } from '../types.ts';

const STORAGE_KEY = 'statpilot_license_v1';

const DEFAULT_STATE: LicenseState = {
  isPro: false,
  licenseKey: null,
  activatedAt: null,
  source: null,
};

function fromBase64Url(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function loadLicenseState(): LicenseState {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_STATE;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<LicenseState>;
    if (parsed.isPro && parsed.licenseKey) {
      return {
        isPro: true,
        licenseKey: parsed.licenseKey,
        email: parsed.email,
        activatedAt: parsed.activatedAt ?? new Date().toISOString(),
        source: parsed.source ?? 'ed25519',
      };
    }
    return DEFAULT_STATE;
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveLicenseState(state: LicenseState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function clearLicenseState(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface LicenseActivationResult {
  ok: boolean;
  state?: LicenseState;
  error?: string;
}

/**
 * Verifies an offline Ed25519-signed license key (`SP1.<payloadB64>.<sigB64>`)
 * using native Web Crypto API — zero server round-trip required and mathematically unforgeable.
 */
export async function verifyAndActivateLicense(
  rawKey: string,
  config: PaymentConfig = PAYMENT_CONFIG
): Promise<LicenseActivationResult> {
  const key = rawKey.trim();
  if (!key || key.length < 16) {
    return { ok: false, error: 'Geçersiz lisans anahtarı / Invalid license key.' };
  }

  if (!key.startsWith('SP1.')) {
    return {
      ok: false,
      error: 'Lisans anahtarı "SP1." ile başlamalıdır / License key must start with "SP1.".',
    };
  }

  const parts = key.split('.');
  if (parts.length !== 3 || !parts[1] || !parts[2]) {
    return { ok: false, error: 'Bozuk lisans anahtarı biçimi / Malformed license key format.' };
  }

  const [, payloadB64, sigB64] = parts;

  try {
    const publicKey = await globalThis.crypto.subtle.importKey(
      'jwk',
      {
        kty: 'OKP',
        crv: 'Ed25519',
        x: config.ed25519PublicKeyX,
        ext: true,
      },
      { name: 'Ed25519' },
      false,
      ['verify']
    );

    const sigBytes = fromBase64Url(sigB64);
    const msgBytes = new TextEncoder().encode(payloadB64);
    const valid = await globalThis.crypto.subtle.verify('Ed25519', publicKey, sigBytes, msgBytes);
    if (!valid) {
      return {
        ok: false,
        error: 'İmza doğrulaması başarısız (anahtar geçersiz veya değiştirilmiş) / Invalid cryptographic signature.',
      };
    }

    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(payloadJson) as { e?: string; p?: string; iat?: number };
    if (payload.p !== 'pro') {
      return { ok: false, error: 'Geçersiz lisans planı / Invalid license tier.' };
    }

    const state: LicenseState = {
      isPro: true,
      licenseKey: key,
      email: payload.e,
      activatedAt: new Date().toISOString(),
      source: 'ed25519',
    };
    saveLicenseState(state);
    return { ok: true, state };
  } catch {
    return {
      ok: false,
      error: 'Lisans doğrulanamadı. Lütfen anahtarın tamamını yapıştırın / Could not verify license key.',
    };
  }
}
