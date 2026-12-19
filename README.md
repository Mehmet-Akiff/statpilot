# StatPilot

**100% client-side, zero-upload survey & thesis statistical analysis engine with automated bilingual (TR/EN) APA 7 Word & Excel reports.**

Live App: **https://mehmet-akiff.github.io/statpilot/**

## Why StatPilot?
- **Zero-Upload Privacy (KVKK / GDPR / Ethics-Board Safe):** Every calculation runs inside browser memory. Sensitive survey responses and thesis datasets never leave the user's device.
- **Pure TypeScript Statistical Engine:** Built-in high-precision distribution routines (Lanczos `logGamma`, Lentz continued fractions for incomplete Beta/Gamma, Abramowitz & Stegun `erfc`) with zero server backend.
- **Automated APA 7 Output:** Generates ready-to-paste Turkish & English academic interpretations, `.doc` APA 7 Word documents, and 6-sheet `.xlsx` Excel workbooks.
- **Offline Cryptographic Licensing:** Pro licenses (`SP1.<payload>.<sig>`) are signed with Ed25519 offline (`tools/issue-license.mjs`) and verified natively via Web Crypto API.

## Architecture

```mermaid
flowchart LR
  A["Excel / CSV Upload\nor Sample Survey (N=120)"] --> B["Column Profiler\n(src/lib/stats.ts)"]
  B --> C["Pure TS Distributions\n(t, F, chi2, Normal)"]
  C --> D["Full Auto Analysis\nDescriptives · Alpha · t/U · ANOVA/KW · r/rho · OLS · chi2"]
  D --> E["Bilingual APA 7 Generator\n(TR & EN)"]
  E --> F["Free CSV / Preview"]
  E --> G["Pro Exports\nAPA 7 .doc + 6-Sheet .xlsx"]
  H["Ed25519 WebCrypto Gate\n(src/lib/license.ts)"] --> G
```

## Local Development & Tests

```powershell
npm.cmd install
npm.cmd run test:run
npm.cmd run build
```

## Operator Tooling

```powershell
# Issue an offline Ed25519-signed Pro license key
node tools/issue-license.mjs buyer@example.com

# Inject live Shopier / Lemon Squeezy / Gumroad checkout URLs and redeploy
node tools/set-checkout.mjs --tr "https://shopier.com/..." --global "https://..."
```

## License

MIT © 2026 Mehmet Akif Ürey
