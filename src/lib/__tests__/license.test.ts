import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import { verifyAndActivateLicense } from '../license.ts';
import type { PaymentConfig } from '../../types.ts';

function toBase64Url(buf: Uint8Array): string {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function makeTestKeys() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubJwk = publicKey.export({ format: 'jwk' });
  const signToken = (payload: Record<string, unknown>) => {
    const payloadB64 = toBase64Url(Buffer.from(JSON.stringify(payload), 'utf8'));
    const sig = crypto.sign(null, Buffer.from(payloadB64, 'utf8'), privateKey);
    return `SP1.${payloadB64}.${toBase64Url(sig)}`;
  };
  return { publicKeyX: pubJwk.x!, signToken };
}

describe('Ed25519 offline license verification', () => {
  it('accepts a validly signed SP1 license key', async () => {
    const { publicKeyX, signToken } = makeTestKeys();
    const token = signToken({ e: 'student@selcuk.edu.tr', p: 'pro', iat: 1766000000 });
    const cfg: PaymentConfig = {
      productName: 'StatPilot Pro',
      trPriceLabel: '299 TL',
      globalPriceLabel: '$14',
      trExpertPriceLabel: '1.500 TL',
      globalExpertPriceLabel: '$59',
      whatsappPhone: '905519393263',
      contactEmail: 'mehmetakifurey@gmail.com',
      trCheckoutUrl: '',
      globalCheckoutUrl: '',
      ed25519PublicKeyX: publicKeyX,
      enableLemonSqueezy: false,
    };

    const res = await verifyAndActivateLicense(token, cfg);
    expect(res.ok).toBe(true);
    expect(res.state?.isPro).toBe(true);
    expect(res.state?.email).toBe('student@selcuk.edu.tr');
    expect(res.state?.source).toBe('ed25519');
  });

  it('rejects a tampered payload or signature', async () => {
    const { publicKeyX, signToken } = makeTestKeys();
    const token = signToken({ e: 'buyer@example.com', p: 'pro', iat: 1766000000 });
    const parts = token.split('.');
    // Flip a middle character (last char of 86-char base64url has 4 unused padding bits)
    const flippedChar = parts[2][10] === 'A' ? 'B' : 'A';
    const tamperedSig = parts[2].slice(0, 10) + flippedChar + parts[2].slice(11);
    const tamperedToken = `${parts[0]}.${parts[1]}.${tamperedSig}`;
    const cfg: PaymentConfig = {
      productName: 'StatPilot Pro',
      trPriceLabel: '299 TL',
      globalPriceLabel: '$14',
      trExpertPriceLabel: '1.500 TL',
      globalExpertPriceLabel: '$59',
      whatsappPhone: '905519393263',
      contactEmail: 'mehmetakifurey@gmail.com',
      trCheckoutUrl: '',
      globalCheckoutUrl: '',
      ed25519PublicKeyX: publicKeyX,
      enableLemonSqueezy: false,
    };

    const res = await verifyAndActivateLicense(tamperedToken, cfg);
    expect(res.ok).toBe(false);
    expect(res.state).toBeUndefined();
  });

  it('rejects empty or malformed keys', async () => {
    const { publicKeyX } = makeTestKeys();
    const cfg: PaymentConfig = {
      productName: 'StatPilot Pro',
      trPriceLabel: '299 TL',
      globalPriceLabel: '$14',
      trExpertPriceLabel: '1.500 TL',
      globalExpertPriceLabel: '$59',
      whatsappPhone: '905519393263',
      contactEmail: 'mehmetakifurey@gmail.com',
      trCheckoutUrl: '',
      globalCheckoutUrl: '',
      ed25519PublicKeyX: publicKeyX,
      enableLemonSqueezy: false,
    };

    expect((await verifyAndActivateLicense('', cfg)).ok).toBe(false);
    expect((await verifyAndActivateLicense('FAKE-KEY-1234', cfg)).ok).toBe(false);
  });

  it('verifies the live master admin key against PAYMENT_CONFIG public key', async () => {
    const masterKey =
      'SP1.eyJlIjoibWVobWV0YWtpZnVyZXlAZ21haWwuY29tIiwicCI6InBybyIsImlhdCI6MTc5NzY5ODM1Mn0.rk2Niw2W4VSZ2PJ2-70cXcjovvbFcryrQsZ-cXWkHex25imi2WBGteWB6EwQVZojlS_4Zue_28GQqvTA0YThBg';
    const res = await verifyAndActivateLicense(masterKey);
    expect(res.ok).toBe(true);
    expect(res.state?.isPro).toBe(true);
    expect(res.state?.email).toBe('mehmetakifurey@gmail.com');
  });
});
