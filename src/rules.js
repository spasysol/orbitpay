import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const statePath = join(dataDir, 'state.json');

/**
 * Rule shapes:
 * - price rule: { type:'price', coinId, condition:'above'|'below',
 *     thresholdUsd, amountXlm, destination, memo }
 *     Fires once when the live CoinGecko price crosses the threshold.
 * - DCA rule: { type:'dca', coinId, intervalMinutes, maxRuns,
 *     priceCapUsd (optional: only run while price <= cap),
 *     amountXlm, destination, memo }
 *     Fires on a schedule, up to maxRuns times.
 * Common: { id, name, status:'active'|'paused'|'triggered'|'completed'|'error',
 *   createdAt, lastCheckedAt, lastPriceUsd, runs: [{ at, priceUsd, txHash,
 *   explorerUrl, amountXlm }], error }
 */
let state = load();

function load() {
  if (existsSync(statePath)) {
    try {
      const parsed = JSON.parse(readFileSync(statePath, 'utf8'));
      if (Array.isArray(parsed.rules)) return parsed;
    } catch {
      // fall through to fresh state
    }
  }
  return { rules: [] };
}

export function save() {
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(statePath, JSON.stringify(state, null, 2));
}

export function listRules() {
  return state.rules;
}

export function addRule(input) {
  const rule = {
    id: randomUUID(),
    name: String(input.name || 'Untitled rule').slice(0, 80),
    type: input.type === 'dca' ? 'dca' : 'price',
    coinId: String(input.coinId || 'stellar').toLowerCase(),
    condition: input.condition === 'below' ? 'below' : 'above',
    thresholdUsd: input.thresholdUsd != null ? Number(input.thresholdUsd) : null,
    intervalMinutes:
      input.intervalMinutes != null ? Number(input.intervalMinutes) : null,
    maxRuns: input.maxRuns != null ? Number(input.maxRuns) : null,
    priceCapUsd: input.priceCapUsd != null ? Number(input.priceCapUsd) : null,
    amountXlm: Number(input.amountXlm),
    destination: String(input.destination || '').trim(),
    memo: input.memo ? String(input.memo).slice(0, 28) : 'OrbitPay',
    status: 'active',
    createdAt: new Date().toISOString(),
    lastCheckedAt: null,
    lastPriceUsd: null,
    lastRunAt: null,
    runs: [],
    error: null,
  };
  if (!Number.isFinite(rule.amountXlm) || rule.amountXlm <= 0) {
    throw new Error('amountXlm must be a positive number');
  }
  if (rule.type === 'price' && !Number.isFinite(rule.thresholdUsd)) {
    throw new Error('price rules need a numeric thresholdUsd');
  }
  if (rule.type === 'dca') {
    if (!Number.isFinite(rule.intervalMinutes) || rule.intervalMinutes <= 0) {
      throw new Error('dca rules need intervalMinutes > 0');
    }
    if (!Number.isFinite(rule.maxRuns) || rule.maxRuns < 1) {
      throw new Error('dca rules need maxRuns >= 1');
    }
  }
  state.rules.push(rule);
  save();
  return rule;
}

export function removeRule(id) {
  const before = state.rules.length;
  state.rules = state.rules.filter((r) => r.id !== id);
  save();
  return state.rules.length < before;
}

export function setRuleStatus(id, status) {
  const rule = state.rules.find((r) => r.id === id);
  if (!rule) return null;
  if (['active', 'paused'].includes(status)) {
    rule.status = status;
    rule.error = null;
    save();
  }
  return rule;
}
