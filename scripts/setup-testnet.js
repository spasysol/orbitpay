// Create + fund Stellar TESTNET accounts for OrbitPay via friendbot.
// Writes the agent secret to .env (gitignored) and prints only public keys.
// Usage: npm run setup [-- --force]
import * as StellarSdk from '@stellar/stellar-sdk';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = join(root, '.env');
const force = process.argv.includes('--force');

async function fund(publicKey) {
  const res = await fetch(`https://friendbot.stellar.org/?addr=${publicKey}`);
  if (!res.ok) throw new Error(`friendbot failed for ${publicKey}: HTTP ${res.status}`);
  return res.json();
}

if (existsSync(envPath) && readFileSync(envPath, 'utf8').includes('STELLAR_SECRET_KEY=S') && !force) {
  console.log('.env already has a STELLAR_SECRET_KEY. Re-run with --force to replace it.');
  process.exit(0);
}

const agent = StellarSdk.Keypair.random();
const recipient = StellarSdk.Keypair.random();
console.log('Funding agent wallet via friendbot (testnet)...');
await fund(agent.publicKey());
console.log('Funding demo recipient wallet via friendbot (testnet)...');
await fund(recipient.publicKey());

writeFileSync(
  envPath,
  [
    '# OrbitPay local env — TESTNET ONLY, never commit this file',
    `STELLAR_SECRET_KEY=${agent.secret()}`,
    'COINGECKO_API_KEY=',
    'COINGECKO_PLAN=public',
    'PORT=8787',
    'POLL_SECONDS=30',
    'MAX_PAYMENT_XLM=100',
    '',
  ].join('\n')
);

console.log('\nDone. Secret key saved to .env (gitignored). Public keys:');
console.log(`  Agent wallet:     ${agent.publicKey()}`);
console.log(`  Demo recipient:   ${recipient.publicKey()}`);
console.log('\nNext: npm start, then open http://localhost:8787');
console.log('Try a rule that pays the demo recipient when XLM is above $0.01.');
