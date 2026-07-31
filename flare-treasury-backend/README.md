# Flare Treasury Backend

A Node.js backend that fetches real, live data from the Flare blockchain
(FXRP wallet balance, FTSO price feeds, portfolio USD valuation) and logs
it to the console. This is the data layer for the "FAssets Treasury
Dashboard" hackathon project.

Everything here is **read-only** and **free** — no API keys, no paid
RPC, no private keys required.

## What it does

1. Connects to Flare (mainnet or Coston2 testnet) via a free public RPC.
2. Looks up the current addresses of Flare's core contracts
   (`FtsoV2`, `AssetManagerFXRP`) via Flare's on-chain `ContractRegistry`
   — the officially recommended pattern, instead of hardcoding
   addresses that can change across upgrades.
3. Fetches live price feeds (FLR/USD, XRP/USD, BTC/USD) from FTSOv2.
4. Fetches a wallet's FXRP balance.
5. Computes a simple USD valuation (FXRP balance × XRP/USD price).
6. Logs everything to the console in readable sections.

## Step-by-step setup

### 1. Prerequisites
- Node.js 18+ installed (`node -v` to check)
- That's it — no other accounts or keys needed.

### 2. Install
```bash
git clone <your-repo-url>
cd flare-treasury-backend
npm install
```

### 3. Configure
```bash
cp .env.example .env
```
Then edit `.env`:
- `NETWORK` — `coston2` (testnet, recommended for the hackathon demo) or
  `mainnet`.
- `WATCH_ADDRESS` — any wallet address you want to inspect. For a quick
  test, get a Coston2 testnet address with FXRP from the
  [Coston2 Faucet](https://faucet.flare.network/coston2) (also gives you
  test FXRP), or just use any address to see a zero balance.

### 4. Run it once
```bash
npm start
```
You should see console output like:
```
============================================================
Flare Treasury Dashboard Backend -- Flare Testnet Coston2
============================================================
RPC: https://coston2-api.flare.network/ext/C/rpc
Watching address: 0xYourAddress...
Current block: 12345678

============================================================
FTSO Price Feeds (live, on-chain)
============================================================
FLR/USD    $0.0234       (updated 2026-08-01T10:00:00.000Z)
XRP/USD    $2.1450       (updated 2026-08-01T10:00:00.000Z)
BTC/USD    $61000.00     (updated 2026-08-01T10:00:00.000Z)

============================================================
FXRP Wallet Balance
============================================================
Token address: 0x...
Balance: 12.5 FXRP

============================================================
Portfolio Valuation
============================================================
12.5 FXRP x $2.1450 = $26.81
```

### 5. (Optional) Run continuously
```bash
npm run dev      # re-runs on file changes, good for development
node src/poll.js # polls and re-logs every POLL_INTERVAL_SECONDS
```

### 6. If a contract lookup fails
FAssets is an evolving system, and registry names can shift across
versions. If you see an error like `Registry returned zero address for
"AssetManagerFXRP"`, run:
```bash
npm run list-registry
```
This dumps every contract name currently registered on your active
network, so you can find and fix the correct name in
`src/config/index.js`.

## Project structure
```
flare-treasury-backend/
├── package.json
├── .env.example
├── README.md
└── src/
    ├── index.js                       # main entry point — fetches + logs everything
    ├── poll.js                        # optional continuous polling wrapper
    ├── config/
    │   └── index.js                   # RPC URLs, registry address, feed IDs
    ├── services/
    │   ├── registry.js                # provider + ContractRegistry lookups
    │   ├── ftso.js                    # FTSO price feed reads
    │   └── fassets.js                 # FXRP balance + AssetManager reads
    ├── abis/
    │   ├── ERC20.json
    │   ├── ContractRegistry.json
    │   ├── FtsoV2.json
    │   └── AssetManager.json
    └── utils/
        └── listRegistryContracts.js   # debug helper (npm run list-registry)
```

## What's implemented vs. roadmap

**Implemented (real, working, live-network reads):**
- Wallet FXRP balance
- FTSO price feeds (FLR/USD, XRP/USD, BTC/USD)
- USD portfolio valuation
- Dynamic contract address resolution (won't break on minor upgrades)

**Roadmap (next steps, not yet wired up):**
- Redemption queue / collateral ratio data from `IAssetManager` — the
  interface exists on-chain, but exact getter signatures should be
  double-checked against the current
  [IAssetManager reference](https://dev.flare.network/fassets/reference/IAssetManager)
  before wiring up, since FAssets is still actively evolving.
- Protocol-specific position reads (lending/LP positions on e.g.
  Firelight or Upshift vaults — see
  [dev.flare.network/fxrp/firelight](https://dev.flare.network/fxrp/firelight)
  and [dev.flare.network/fxrp/upshift](https://dev.flare.network/fxrp/upshift)
  for their current contract references).
- Historical data (price/yield charts) via `eth_getLogs` or a subgraph.
- Multisig/treasury mode via Safe's API.

## Notes on accuracy

The RPC endpoints, `ContractRegistry` address, and FTSO feed ID format
in this project are taken directly from Flare's official developer
docs (dev.flare.network) as of August 2026. The FAssets/AssetManager
system is actively evolving, so before a real submission, re-check the
[FAssets Developer Guides](https://dev.flare.network/fassets/developer-guides)
for anything beyond the balance/price reads implemented here.
