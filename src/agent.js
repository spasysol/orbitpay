import { config } from './config.js';
import { fetchPrices, priceSourceLabel } from './prices.js';
import { listRules, save } from './rules.js';
import { sendPayment, agentKeypair, getBalance } from './stellar.js';

let lastPrices = {};
let lastPriceAt = null;
let lastError = null;
let ticking = false;

export function agentStatus() {
  let publicKey = null;
  try {
    publicKey = agentKeypair().publicKey();
  } catch {
    // wallet not configured yet
  }
  return {
    network: 'Stellar testnet',
    agentPublicKey: publicKey,
    explorerAccountUrl: publicKey ? config.explorerAccountUrl(publicKey) : null,
    priceSource: priceSourceLabel(),
    pollSeconds: config.pollSeconds,
    lastPrices,
    lastPriceAt,
    lastError,
  };
}

export async function agentBalance() {
  return getBalance(agentKeypair().publicKey());
}

function priceRuleMet(rule, price) {
  if (price == null) return false;
  return rule.condition === 'above'
    ? price >= rule.thresholdUsd
    : price <= rule.thresholdUsd;
}

function dcaDue(rule, price, now) {
  if (rule.runs.length >= rule.maxRuns) return false;
  if (rule.priceCapUsd != null && (price == null || price > rule.priceCapUsd)) {
    return false;
  }
  const last = rule.lastRunAt ? Date.parse(rule.lastRunAt) : Date.parse(rule.createdAt);
  // First run is due immediately at creation; later runs wait the interval.
  if (rule.runs.length === 0) return true;
  return now - last >= rule.intervalMinutes * 60_000;
}

async function executeRule(rule, price) {
  const { hash, explorerUrl } = await sendPayment({
    destination: rule.destination,
    amountXlm: rule.amountXlm,
    memo: rule.memo,
  });
  const run = {
    at: new Date().toISOString(),
    priceUsd: price ?? null,
    amountXlm: rule.amountXlm,
    destination: rule.destination,
    txHash: hash,
    explorerUrl,
  };
  rule.runs.push(run);
  rule.lastRunAt = run.at;
  rule.error = null;
  if (rule.type === 'price') rule.status = 'triggered';
  if (rule.type === 'dca' && rule.runs.length >= rule.maxRuns) {
    rule.status = 'completed';
  }
  console.log(
    `[orbitpay] rule "${rule.name}" paid ${rule.amountXlm} XLM -> ${rule.destination} tx ${hash}`
  );
  return run;
}

/** One evaluation pass: fetch prices, fire any rules whose condition is met. */
export async function tick() {
  if (ticking) return;
  ticking = true;
  try {
    const active = listRules().filter((r) => r.status === 'active');
    const coinIds = [...new Set(['stellar', 'bitcoin', ...active.map((r) => r.coinId)])];
    lastPrices = await fetchPrices(coinIds);
    lastPriceAt = new Date().toISOString();
    lastError = null;
    const now = Date.now();
    for (const rule of active) {
      const price = lastPrices[rule.coinId] ?? null;
      rule.lastCheckedAt = lastPriceAt;
      rule.lastPriceUsd = price;
      const due =
        rule.type === 'price' ? priceRuleMet(rule, price) : dcaDue(rule, price, now);
      if (!due) continue;
      try {
        await executeRule(rule, price);
      } catch (err) {
        rule.error = String(err?.message || err);
        console.error(`[orbitpay] rule "${rule.name}" failed: ${rule.error}`);
      }
    }
    save();
  } catch (err) {
    lastError = String(err?.message || err);
    console.error(`[orbitpay] tick failed: ${lastError}`);
  } finally {
    ticking = false;
  }
}

export function startAgent() {
  console.log(
    `[orbitpay] agent polling every ${config.pollSeconds}s, prices via ${priceSourceLabel()}`
  );
  tick();
  return setInterval(tick, config.pollSeconds * 1000);
}

// Run standalone: npm run agent
if (import.meta.url === `file://${process.argv[1]}`) {
  startAgent();
}
