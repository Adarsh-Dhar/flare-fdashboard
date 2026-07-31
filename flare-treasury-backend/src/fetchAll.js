/**
 * fetchAll.js — comprehensive data-fetch script for the Flare Treasury Dashboard.
 *
 * Covers every data source described in the spec:
 *   1. FTSO live price feeds (FLR, XRP, BTC, ETH, SOL)
 *   2. Wallet balances — native FLR + FXRP ERC-20
 *   3. USD portfolio valuation (balance × FTSO price)
 *   4. FAssets protocol parameters (lot size, fees, minting cap, liquidation ladder)
 *   5. Historical mint & redemption events (eth_getLogs, last 10 000 blocks)
 *
 * Everything is free: direct RPC calls to Flare mainnet / Coston2.
 * No private key, no API key, no paid indexer required.
 *
 * Usage:
 *   node src/fetchAll.js                  # uses .env settings
 *   NETWORK=mainnet node src/fetchAll.js  # force mainnet
 */

import { ethers } from "ethers";
import { ACTIVE_NETWORK, NETWORKS, WATCH_ADDRESS } from "./config/index.js";
import { getProvider } from "./services/registry.js";
import { getFeedPrices } from "./services/ftso.js";
import { getFlrBalance, getFxrpBalance, getAssetManagerSettings } from "./services/fassets.js";
import { getWalletHistory } from "./services/history.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function header(title) {
  const bar = "═".repeat(62);
  console.log(`\n╔${bar}╗`);
  console.log(`║  ${title.padEnd(60)}║`);
  console.log(`╚${bar}╝`);
}

function row(label, value, unit = "") {
  const l = String(label).padEnd(38);
  const v = String(value);
  const u = unit ? `  ${unit}` : "";
  console.log(`  ${l} ${v}${u}`);
}

function warn(label, err) {
  console.error(`  ⚠  ${label}: ${err.message}`);
}

// ---------------------------------------------------------------------------
// Section runners — each returns structured data AND logs it
// ---------------------------------------------------------------------------

async function fetchNetworkInfo() {
  header("Network");
  const net = NETWORKS[ACTIVE_NETWORK];
  const provider = getProvider();
  const [blockNumber, network] = await Promise.all([
    provider.getBlockNumber(),
    provider.getNetwork(),
  ]);
  row("Network", net.name);
  row("Chain ID", network.chainId.toString());
  row("RPC", net.rpcUrl);
  row("Current block", blockNumber.toLocaleString());
  row("Watching address", WATCH_ADDRESS);
  return { name: net.name, chainId: Number(network.chainId), blockNumber };
}

async function fetchPrices() {
  header("FTSO Live Price Feeds");
  const symbols = ["FLR/USD", "XRP/USD", "BTC/USD", "ETH/USD", "SOL/USD"];
  try {
    const prices = await getFeedPrices(symbols);
    prices.forEach((p) => {
      row(
        p.symbol,
        `$${p.price.toFixed(p.price < 1 ? 6 : 4)}`,
        `(updated ${p.timestampISO})`
      );
    });
    return prices;
  } catch (err) {
    warn("FTSO prices", err);
    return [];
  }
}

async function fetchBalances(prices) {
  header("Wallet Balances");

  const xrpPrice = prices.find((p) => p.symbol === "XRP/USD")?.price ?? null;
  const flrPrice = prices.find((p) => p.symbol === "FLR/USD")?.price ?? null;

  let flrData = null;
  let fxrpData = null;
  let totalUsd = 0;

  try {
    flrData = await getFlrBalance(WATCH_ADDRESS);
    const usd = flrPrice != null ? flrData.balance * flrPrice : null;
    if (usd != null) totalUsd += usd;
    row(
      "FLR (native)",
      flrData.balance.toFixed(4),
      usd != null ? `≈ $${usd.toFixed(2)}` : ""
    );
  } catch (err) {
    warn("FLR balance", err);
  }

  try {
    fxrpData = await getFxrpBalance(WATCH_ADDRESS);
    const usd = xrpPrice != null ? fxrpData.balance * xrpPrice : null;
    if (usd != null) totalUsd += usd;
    row(
      `FXRP  (${fxrpData.tokenAddress.slice(0, 10)}…)`,
      fxrpData.balance.toFixed(6),
      usd != null ? `≈ $${usd.toFixed(2)}` : ""
    );
  } catch (err) {
    warn("FXRP balance", err);
  }

  console.log("  " + "─".repeat(60));
  row("Total portfolio (USD est.)", `$${totalUsd.toFixed(2)}`);

  return { flr: flrData, fxrp: fxrpData, totalUsd };
}

async function fetchFassetsProtocol() {
  header("FAssets Protocol Parameters  (AssetManager.getSettings)");
  try {
    const s = await getAssetManagerSettings();

    row("Lot size", s.lotSizeFormatted.toFixed(2), "XRP");
    row("Min redeemable amount", s.minimumRedeemFormatted.toFixed(6), "XRP");
    row("Redemption fee", `${s.redemptionFeePct.toFixed(2)}%`, `(${s.redemptionFeeBIPS} bps)`);
    row(
      "Collateral reservation fee",
      `${s.collateralReservationFeePct.toFixed(2)}%`,
      `(${s.collateralReservationFeeBIPS} bps)`
    );
    row("Reservation fee for 1 lot", s.reservationFeeFor1LotFlr.toFixed(6), "FLR");
    row(
      "Minting cap",
      s.mintingCapFormatted != null ? `${s.mintingCapFormatted.toFixed(2)} XRP` : "unlimited"
    );
    row("CCB time (before liquidation)", `${s.ccbTimeSeconds}s`, `(${(s.ccbTimeSeconds / 3600).toFixed(1)}h)`);
    row(
      "Liquidation premium steps",
      s.liquidationCollateralFactorBIPS.map((f) => `${(f / 100).toFixed(0)}%`).join(" → ")
    );
    row("Underlying payment window", `${s.underlyingSecondsForPayment}s`);
    row("Available agents", s.availableAgentCount);

    return s;
  } catch (err) {
    warn("AssetManager settings", err);
    return null;
  }
}

async function fetchHistory() {
  header("Historical Events  (last 10 000 blocks via eth_getLogs)");
  try {
    const history = await getWalletHistory(WATCH_ADDRESS, 10_000);

    row("Block range scanned", `${history.fromBlock.toLocaleString()} → ${history.toBlock.toLocaleString()}`);
    row("Blocks scanned", (history.toBlock - history.fromBlock).toLocaleString());
    row("MintingExecuted events (global)", history.mints.length);
    row(`RedemptionRequested by this wallet`, history.redemptions.length);

    if (history.mints.length > 0) {
      console.log("\n  Recent mints (up to 5):");
      history.mints.slice(-5).forEach((e) => {
        console.log(
          `    block ${e.blockNumber}  tx ${e.txHash.slice(0, 14)}…` +
          `  minted=${e.mintedAmountUBA} UBA`
        );
      });
    }

    if (history.redemptions.length > 0) {
      console.log(`\n  Redemption requests by ${WATCH_ADDRESS.slice(0, 10)}… (up to 5):`);
      history.redemptions.slice(-5).forEach((e) => {
        console.log(
          `    block ${e.blockNumber}  requestId=${e.requestId}` +
          `  value=${e.valueUBA} UBA  fee=${e.feeUBA} UBA`
        );
      });
    }

    return history;
  } catch (err) {
    warn("Event history", err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  if (!WATCH_ADDRESS || !ethers.isAddress(WATCH_ADDRESS)) {
    console.error(
      "\nERROR: Set a valid WATCH_ADDRESS in your .env file " +
        "(copy .env.example to .env first).\n"
    );
    process.exit(1);
  }

  console.log(`\nFlare Treasury Dashboard — Full Data Fetch`);
  console.log(`Timestamp: ${new Date().toISOString()}`);

  // Run sequentially so the log reads top-to-bottom as a coherent report.
  // Individual sections use Promise.all internally where safe.
  const networkInfo = await fetchNetworkInfo();
  const prices      = await fetchPrices();
  const balances    = await fetchBalances(prices);
  const protocol    = await fetchFassetsProtocol();
  const history     = await fetchHistory();

  // ── Final JSON summary (machine-readable, easy to pipe to a frontend) ───
  header("JSON Summary");
  const summary = {
    fetchedAt: new Date().toISOString(),
    network: networkInfo,
    prices: prices.map(({ symbol, price, timestampISO }) => ({ symbol, price, timestampISO })),
    wallet: {
      address: WATCH_ADDRESS,
      flrBalance: balances.flr?.balance ?? null,
      fxrpBalance: balances.fxrp?.balance ?? null,
      fxrpTokenAddress: balances.fxrp?.tokenAddress ?? null,
      totalUsd: balances.totalUsd,
    },
    protocol: protocol
      ? {
          lotSizeXrp: protocol.lotSizeFormatted,
          redemptionFeePct: protocol.redemptionFeePct,
          collateralReservationFeePct: protocol.collateralReservationFeePct,
          mintingCap: protocol.mintingCapFormatted ?? "unlimited",
          availableAgents: protocol.availableAgentCount,
          ccbTimeSeconds: protocol.ccbTimeSeconds,
          liquidationStepsBIPS: protocol.liquidationCollateralFactorBIPS,
        }
      : null,
    history: history
      ? {
          fromBlock: history.fromBlock,
          toBlock: history.toBlock,
          mintCount: history.mints.length,
          redemptionCount: history.redemptions.length,
        }
      : null,
  };

  console.log(JSON.stringify(summary, null, 2));

  header("Done");
}

main().catch((err) => {
  console.error("\nFatal error:", err);
  process.exitCode = 1;
});
