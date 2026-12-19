import type { PaymentConfig } from '../types.ts';

/**
 * Central payment & cryptographic licensing configuration.
 * To connect live Shopier / Lemon Squeezy / Gumroad checkout links:
 *   node tools/set-checkout.mjs --tr "https://shopier.com/..." --global "https://..."
 * Or run ODEME_LINKI_BAGLA.bat.
 */
export const PAYMENT_CONFIG: PaymentConfig = {
  productName: 'StatPilot Pro',
  trPriceLabel: '299 TL',
  globalPriceLabel: '$14',
  trExpertPriceLabel: '1.500 TL',
  globalExpertPriceLabel: '$59',
  whatsappPhone: '905519393263',
  contactEmail: 'mehmetakifurey@gmail.com',
  trCheckoutUrl: '',
  globalCheckoutUrl: '',
  ed25519PublicKeyX: 'D37iVDfTglAqw_Nw_hxXGkZKYg33UCYoPKl4QYNKMik',
  enableLemonSqueezy: false,
};
