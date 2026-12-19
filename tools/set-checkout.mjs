import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAYMENT_FILE = path.join(ROOT, 'src', 'config', 'payment.ts');

const args = process.argv.slice(2);
let trUrl = null;
let globalUrl = null;
let skipDeploy = false;

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--tr' && args[i + 1]) {
    trUrl = args[++i].trim();
  } else if (a === '--global' && args[i + 1]) {
    globalUrl = args[++i].trim();
  } else if (a === '--no-deploy') {
    skipDeploy = true;
  } else if (!a.startsWith('--') && !trUrl && !globalUrl) {
    trUrl = a.trim();
    globalUrl = a.trim();
  }
}

if (!trUrl && !globalUrl) {
  console.error('Usage: node tools/set-checkout.mjs --tr "<URL>" --global "<URL>" [--no-deploy]');
  console.error('   or: node tools/set-checkout.mjs "<URL>"');
  process.exit(1);
}

for (const u of [trUrl, globalUrl].filter(Boolean)) {
  if (!/^https:\/\/\S+$/i.test(u)) {
    console.error(`Invalid URL (must start with https://): ${u}`);
    process.exit(1);
  }
}

let content = fs.readFileSync(PAYMENT_FILE, 'utf8');
if (trUrl) {
  content = content.replace(/trCheckoutUrl:\s*'[^']*'/, `trCheckoutUrl: '${trUrl.replace(/'/g, '')}'`);
}
if (globalUrl) {
  content = content.replace(/globalCheckoutUrl:\s*'[^']*'/, `globalCheckoutUrl: '${globalUrl.replace(/'/g, '')}'`);
}
fs.writeFileSync(PAYMENT_FILE, content, 'utf8');
console.log('Updated src/config/payment.ts successfully.');

if (skipDeploy) {
  process.exit(0);
}

console.log('Running production build...');
execSync('npm.cmd run build', { cwd: ROOT, stdio: 'inherit' });

console.log('Committing and pushing updated checkout URL...');
execSync('git add src/config/payment.ts', { cwd: ROOT, stdio: 'inherit' });
try {
  execSync('git commit -m "chore: update live checkout URL"', { cwd: ROOT, stdio: 'inherit' });
} catch {
  console.log('No changes to commit.');
}
execSync(
  "git -c credential.https://github.com.helper= -c credential.https://github.com.helper=manager push -u origin main",
  { cwd: ROOT, stdio: 'inherit' }
);
console.log('Done! GitHub Actions will deploy the live checkout URL to https://mehmet-akiff.github.io/statpilot/');
