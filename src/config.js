// OrbitPay configuration. Testnet only, by design: the Horizon URL and
// network passphrase are hard-coded to Stellar testnet so this agent can
// never move real funds, even if misconfigured.
export const config = {
  horizonUrl: 'https://horizon-testnet.stellar.org',
  networkPassphrase: 'Test SDF Network ; September 2015',
  explorerTxUrl: (hash) => `https://stellar.expert/explorer/testnet/tx/${hash}`,
  explorerAccountUrl: (addr) =>
    `https://stellar.expert/explorer/testnet/account/${addr}`,
  secretKey: process.env.STELLAR_SECRET_KEY || '',
  coingeckoApiKey: process.env.COINGECKO_API_KEY || '',
  coingeckoPlan: (process.env.COINGECKO_PLAN || 'public').toLowerCase(),
  port: Number(process.env.PORT || 8787),
  pollSeconds: Math.max(10, Number(process.env.POLL_SECONDS || 30)),
  maxPaymentXlm: Number(process.env.MAX_PAYMENT_XLM || 100),
};
