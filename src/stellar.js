import * as StellarSdk from '@stellar/stellar-sdk';
import { config } from './config.js';

const server = new StellarSdk.Horizon.Server(config.horizonUrl);

export function agentKeypair() {
  if (!config.secretKey) {
    throw new Error(
      'STELLAR_SECRET_KEY is not set. Run `npm run setup` to create and fund a testnet wallet, then put the secret in .env (see .env.example).'
    );
  }
  return StellarSdk.Keypair.fromSecret(config.secretKey);
}

export async function getBalance(publicKey) {
  const account = await server.loadAccount(publicKey);
  const native = account.balances.find((b) => b.asset_type === 'native');
  return native ? Number(native.balance) : 0;
}

export async function accountExists(publicKey) {
  try {
    await server.loadAccount(publicKey);
    return true;
  } catch (err) {
    if (err?.response?.status === 404) return false;
    throw err;
  }
}

/**
 * Send a native XLM payment on Stellar testnet. If the destination account
 * does not exist yet, create it with the payment amount as starting balance
 * (must be >= 1 XLM in that case).
 * Returns { hash, ledger, explorerUrl }.
 */
export async function sendPayment({ destination, amountXlm, memo }) {
  if (!StellarSdk.StrKey.isValidEd25519PublicKey(destination)) {
    throw new Error(`Invalid Stellar destination address: ${destination}`);
  }
  const amount = Number(amountXlm);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Invalid payment amount: ${amountXlm}`);
  }
  if (amount > config.maxPaymentXlm) {
    throw new Error(
      `Payment ${amount} XLM exceeds MAX_PAYMENT_XLM=${config.maxPaymentXlm} safety cap`
    );
  }

  const keypair = agentKeypair();
  const source = await server.loadAccount(keypair.publicKey());
  const exists = await accountExists(destination);
  if (!exists && amount < 1) {
    throw new Error(
      'Destination account does not exist on testnet; first payment must be at least 1 XLM to create it'
    );
  }

  const builder = new StellarSdk.TransactionBuilder(source, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  });
  if (exists) {
    builder.addOperation(
      StellarSdk.Operation.payment({
        destination,
        asset: StellarSdk.Asset.native(),
        amount: amount.toFixed(7),
      })
    );
  } else {
    builder.addOperation(
      StellarSdk.Operation.createAccount({
        destination,
        startingBalance: amount.toFixed(7),
      })
    );
  }
  if (memo) builder.addMemo(StellarSdk.Memo.text(String(memo).slice(0, 28)));

  const tx = builder.setTimeout(60).build();
  tx.sign(keypair);
  const result = await server.submitTransaction(tx);
  return {
    hash: result.hash,
    ledger: result.ledger,
    explorerUrl: config.explorerTxUrl(result.hash),
  };
}
