import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRIVATE_DIR = path.join(ROOT, '.private');
const PRIV_PATH = path.join(PRIVATE_DIR, 'ed25519-private.pem');
const PUB_JWK_PATH = path.join(PRIVATE_DIR, 'public-jwk.json');

fs.mkdirSync(PRIVATE_DIR, { recursive: true });

if (fs.existsSync(PRIV_PATH) && fs.existsSync(PUB_JWK_PATH)) {
  const existing = JSON.parse(fs.readFileSync(PUB_JWK_PATH, 'utf8'));
  console.log(`EXISTING_KEYPAIR_REUSED`);
  console.log(`PUBLIC_KEY_X=${existing.x}`);
  process.exit(0);
}

const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
const privPem = privateKey.export({ type: 'pkcs8', format: 'pem' });
const pubJwk = publicKey.export({ format: 'jwk' });

fs.writeFileSync(PRIV_PATH, privPem, { encoding: 'utf8', mode: 0o600 });
fs.writeFileSync(PUB_JWK_PATH, JSON.stringify({ kty: pubJwk.kty, crv: pubJwk.crv, x: pubJwk.x }, null, 2), 'utf8');

console.log(`KEYPAIR_GENERATED`);
console.log(`PUBLIC_KEY_X=${pubJwk.x}`);
