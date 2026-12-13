# OrbitPay — bukti eksekusi testnet (2026-12-13)

Verifikasi lokal oleh builder, 13 Des 2026 ~09:58–10:01 WIB.
Server jalan di http://localhost:8787 (POLL_SECONDS=15 untuk demo),
harga dari CoinGecko public API tanpa key (dilabeli jujur di dashboard).

- Agent wallet (testnet): GC3H6O2GMYTOH34AGSFINDGKMNRBS6UGF4JD3RKROYDDRLSPOZPCH4KD
  https://stellar.expert/explorer/testnet/account/GC3H6O2GMYTOH34AGSFINDGKMNRBS6UGF4JD3RKROYDDRLSPOZPCH4KD
- Demo recipient (testnet): GADVCBZ34PKMAAWLABVWREL6S7WTTAGR25ASINMHORRSDHKWYMH3MHGZ
  https://stellar.expert/explorer/testnet/account/GADVCBZ34PKMAAWLABVWREL6S7WTTAGR25ASINMHORRSDHKWYMH3MHGZ
- Saldo agent: 10.000 XLM (friendbot) -> 9.989,49995 XLM setelah 5 pembayaran + fee.

## Pembayaran yang dieksekusi agent

1. Price rule "Pay when XLM above 1 cent" — XLM $0.123795 >= $0.01 -> 5 XLM
   tx 1b43e17cc9240d82a7d0e89c9ca455a444a5aa527eff05111ae46c2bc9d76ecf
   https://stellar.expert/explorer/testnet/tx/1b43e17cc9240d82a7d0e89c9ca455a444a5aa527eff05111ae46c2bc9d76ecf
   (dicek ulang via Horizon: successful=true, ledger 6221408, memo "OrbitPay demo")
2. Price rule "Dip payment while BTC under 100k" — BTC $47,917 <= $100,000 -> 2.5 XLM
   tx f3008823e1e55d9f745f0b7057530c48b28fa850ae6f5e8e87a264d16d985165
   https://stellar.expert/explorer/testnet/tx/f3008823e1e55d9f745f0b7057530c48b28fa850ae6f5e8e87a264d16d985165
3. DCA "1 XLM while XLM under $1", interval 1 menit, max 3 run — completed 3/3:
   - run 1: 1 XLM @ $0.123795, tx b1122ab01b9c1167c276447275b0868006c9467445ba762b769d16d43489313f
   - run 2: 1 XLM @ $0.123731, tx 5ba859441a526f9cc6fe1baa1cc8ef03a8705a1d88262d80420833d36a87f4a7
   - run 3: 1 XLM @ $0.123666, tx 367df709c664fc80f1399ef2984146b1804e257ee0ffbae7de4bcc55a8faf27f
   Explorer: https://stellar.expert/explorer/testnet/tx/<hash>

Total dibayar agent: 10,5 XLM testnet dalam 5 transaksi nyata.

## Catatan

- Screenshot dashboard tidak diambil (tidak ada headless browser di VM ini);
  dashboard terverifikasi ke-load via HTTP (title + /api/state JSON benar).
- Secret key hanya ada di .env lokal (gitignored), tidak di file ini/README.
- Soroban contract: tidak dibuat di build ini — pembayaran Stellar klasik
  yang jalan penuh dipilih daripada contract setengah jadi; escrow Soroban
  masuk roadmap README.
