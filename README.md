# OrbitPay — conditional payment agent on Stellar

OrbitPay lets you set payment rules like *"send 5 XLM to this address when
XLM rises above $0.20"* or *"DCA 1 XLM every hour while XLM stays under
$1"*. An agent watches live prices from CoinGecko and, the moment a rule's
condition is met, executes a real Stellar payment and records the
transaction hash. A small dashboard shows live prices, active rules, the
agent wallet balance, and the full on-chain payment history with explorer
links.

Built for **Stellar Hacks: Full Orbit** (DoraHacks). It combines three of
the hackathon tags in one working product: **Payments**, **AI Agents**, and
live market data.

**Testnet only, by design.** The Horizon URL and network passphrase are
hard-coded to Stellar testnet in `src/config.js`, so the agent can never
move real funds, even if misconfigured. A per-payment safety cap
(`MAX_PAYMENT_XLM`, default 100) is enforced before signing.

## Proof it works (Stellar testnet)

Agent wallet: [`GC3H6O2GMYTOH34AGSFINDGKMNRBS6UGF4JD3RKROYDDRLSPOZPCH4KD`](https://stellar.expert/explorer/testnet/account/GC3H6O2GMYTOH34AGSFINDGKMNRBS6UGF4JD3RKROYDDRLSPOZPCH4KD)
Demo recipient: [`GADVCBZ34PKMAAWLABVWREL6S7WTTAGR25ASINMHORRSDHKWYMH3MHGZ`](https://stellar.expert/explorer/testnet/account/GADVCBZ34PKMAAWLABVWREL6S7WTTAGR25ASINMHORRSDHKWYMH3MHGZ)

Payments executed autonomously by the agent on 2026-12-13 (prices from
CoinGecko's public API at trigger time):

| Rule | Trigger | Paid | Transaction |
| --- | --- | --- | --- |
| Pay when XLM above 1 cent | XLM = $0.123795 ≥ $0.01 | 5 XLM | [`1b43e17c…`](https://stellar.expert/explorer/testnet/tx/1b43e17cc9240d82a7d0e89c9ca455a444a5aa527eff05111ae46c2bc9d76ecf) |
| Dip payment while BTC under 100k | BTC = $47,917 ≤ $100,000 | 2.5 XLM | [`f3008823…`](https://stellar.expert/explorer/testnet/tx/f3008823e1e55d9f745f0b7057530c48b28fa850ae6f5e8e87a264d16d985165) |
| DCA 1 XLM while XLM under $1 (run 1/3) | schedule + XLM = $0.123795 | 1 XLM | [`b1122ab0…`](https://stellar.expert/explorer/testnet/tx/b1122ab01b9c1167c276447275b0868006c9467445ba762b769d16d43489313f) |
| DCA run 2/3 | schedule + XLM = $0.123731 | 1 XLM | [`5ba85944…`](https://stellar.expert/explorer/testnet/tx/5ba859441a526f9cc6fe1baa1cc8ef03a8705a1d88262d80420833d36a87f4a7) |
| DCA run 3/3 | schedule + XLM = $0.123666 | 1 XLM | [`367df709…`](https://stellar.expert/explorer/testnet/tx/367df709c664fc80f1399ef2984146b1804e257ee0ffbae7de4bcc55a8faf27f) |

## How it works

```
CoinGecko prices ──poll──▶ agent (src/agent.js) ──condition met──▶ Stellar testnet payment
                                │                                        │
                          rules (data/state.json)              tx hash recorded
                                │
                     dashboard (public/index.html) ◀── /api/state
```

- **Price rules** fire once when a coin's USD price crosses your threshold
  (`above` / `below`).
- **DCA rules** fire on an interval up to `maxRuns` times, optionally only
  while the price is at or below a cap ("buy the dip" DCA).
- Payments use classic Stellar payment operations via
  `@stellar/stellar-sdk`; if the destination account doesn't exist yet, the
  first payment creates it (≥ 1 XLM).
- Prices come from CoinGecko. Without a key it uses the public keyless
  endpoint (rate-limited); the dashboard labels the active source honestly.

## Run it yourself (judges: start here)

Requirements: Node.js ≥ 18. No other services.

```bash
git clone <this-repo>
cd orbitpay
npm install
npm run setup   # creates + funds YOUR OWN testnet wallets via friendbot,
                # writes the agent secret to .env (gitignored)
npm start       # dashboard + agent on http://localhost:8787
```

Then open <http://localhost:8787>, paste any testnet `G...` address as the
destination (the setup script prints a funded demo recipient), create a
rule — e.g. *stellar above $0.01, pay 5 XLM* — and watch it trigger within
one poll cycle, with the transaction linked in Payment history.

### Environment variables (`.env`, see `.env.example`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `STELLAR_SECRET_KEY` | yes | Agent wallet secret (testnet `S...`). Created by `npm run setup`. Never commit it. |
| `COINGECKO_API_KEY` | no | CoinGecko API key. Empty = public keyless endpoint. |
| `COINGECKO_PLAN` | no | `public` (default), `demo`, or `pro` (Pro host + header). |
| `PORT` | no | Dashboard port, default `8787`. |
| `POLL_SECONDS` | no | Price poll interval, default `30` (min 10). |
| `MAX_PAYMENT_XLM` | no | Per-payment safety cap, default `100`. |

### API

- `GET /api/state` — agent status, live prices, balance, all rules + runs
- `POST /api/rules` — create a rule (JSON; see `src/rules.js` for fields)
- `POST /api/rules/:id/pause` · `POST /api/rules/:id/resume`
- `DELETE /api/rules/:id`
- `npm run agent` — run the agent headless without the dashboard

## Project layout

```
src/config.js    testnet endpoints, env config, safety cap
src/prices.js    CoinGecko price fetching (public / demo / pro)
src/stellar.js   wallet, balance, payment execution via Horizon
src/rules.js     rule model + JSON persistence (data/state.json)
src/agent.js     poll loop: evaluate rules, execute payments
src/server.js    HTTP API + dashboard hosting
public/index.html  dashboard (no build step)
scripts/setup-testnet.js  create + fund testnet wallets via friendbot
```

## Roadmap

- Soroban escrow contract so funds are locked on-chain until the condition
  is met, instead of trusting the agent wallet.
- Multi-asset payments (USDC and other Stellar assets), price alerts via
  webhook, and rule templates (payroll, rent, savings sweeps).

## License

MIT — see [LICENSE](LICENSE).
