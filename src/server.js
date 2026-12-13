import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { listRules, addRule, removeRule, setRuleStatus } from './rules.js';
import { startAgent, tick, agentStatus, agentBalance } from './agent.js';

const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const indexHtml = readFileSync(join(publicDir, 'index.html'), 'utf8');

function json(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 100_000) reject(new Error('body too large'));
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error('invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(indexHtml);
    }
    if (req.method === 'GET' && url.pathname === '/api/state') {
      let balanceXlm = null;
      try {
        balanceXlm = await agentBalance();
      } catch {
        // wallet not configured / not funded yet
      }
      return json(res, 200, {
        ...agentStatus(),
        balanceXlm,
        rules: listRules(),
      });
    }
    if (req.method === 'POST' && url.pathname === '/api/rules') {
      const rule = addRule(await readBody(req));
      tick(); // evaluate immediately so already-met conditions fire now
      return json(res, 201, rule);
    }
    const ruleMatch = url.pathname.match(/^\/api\/rules\/([\w-]+)(\/(pause|resume))?$/);
    if (ruleMatch && req.method === 'DELETE' && !ruleMatch[2]) {
      return json(res, 200, { removed: removeRule(ruleMatch[1]) });
    }
    if (ruleMatch && req.method === 'POST' && ruleMatch[2]) {
      const rule = setRuleStatus(
        ruleMatch[1],
        ruleMatch[3] === 'pause' ? 'paused' : 'active'
      );
      if (!rule) return json(res, 404, { error: 'rule not found' });
      return json(res, 200, rule);
    }
    return json(res, 404, { error: 'not found' });
  } catch (err) {
    return json(res, 400, { error: String(err?.message || err) });
  }
});

server.listen(config.port, () => {
  console.log(`[orbitpay] dashboard at http://localhost:${config.port}`);
  startAgent();
});
