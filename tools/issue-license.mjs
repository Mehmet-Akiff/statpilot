import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRIVATE_DIR = path.join(ROOT, '.private');
const PRIV_PATH = path.join(PRIVATE_DIR, 'ed25519-private.pem');

function toBase64Url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

const rawArgs = process.argv.slice(2);
const saveMaster = rawArgs.includes('--save-master');
const emailArg = rawArgs.find((a) => !a.startsWith('--')) || 'buyer@statpilot.local';
const email = emailArg.trim().toLowerCase();

if (!email || email.length < 3) {
  console.error('Usage: node tools/issue-license.mjs <buyer-email-or-label> [--save-master]');
  process.exit(1);
}

if (!fs.existsSync(PRIV_PATH)) {
  console.error('Private key missing at .private/ed25519-private.pem. Run tools/keygen.mjs first.');
  process.exit(1);
}

const privPem = fs.readFileSync(PRIV_PATH, 'utf8');
const privateKey = crypto.createPrivateKey(privPem);

const payloadObj = {
  e: email,
  p: 'pro',
  iat: Math.floor(Date.now() / 1000),
};
const payloadB64 = toBase64Url(Buffer.from(JSON.stringify(payloadObj), 'utf8'));
const signature = crypto.sign(null, Buffer.from(payloadB64, 'utf8'), privateKey);
const sigB64 = toBase64Url(signature);
const licenseKey = `SP1.${payloadB64}.${sigB64}`;

if (saveMaster) {
  fs.writeFileSync(path.join(PRIVATE_DIR, 'master-admin-key.txt'), `${licenseKey}\n`, 'utf8');
}

console.log(licenseKey);
