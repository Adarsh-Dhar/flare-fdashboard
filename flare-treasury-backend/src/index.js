import { ACTIVE_NETWORK, NETWORKS, WATCH_ADDRESS } from "./config/index.js";
import { getProvider } from "./services/registry.js";
import { getFeedPrices } from "./services/ftso.js";
import { getFxrpBalance, getRedemptionInfo } from "./services/fassets.js";
import { ethers } from "ethers";

function logSection(title) {
  console.log("\n" + "=".repeat(60));
  console.log(title);
  console.log("=".repeat(60));
}

async function main() {
  const net = NETWORKS[ACTIVE_NETWORK];

  if (!WATCH_ADDRESS || !ethers.isAddress(WATCH_ADDRESS)) {
    console.error(
      "\nERROR: Set a valid WATCH_ADDRESS in your .env file " +
        "(copy .env.example to .env first).\n"
    );
    process.exit(1);
  }

  logSection(`Flare Treasury Dashboard Backend -- ${net.name}`);
  console.log("RPC:", net.rpcUrl);
  console.log("Watching address:", WATCH_ADDRESS);

  // Sanity check: confirm we can actually talk to the chain.
  const provider = getProvider();
  const blockNumber = await provider.getBlockNumber();
  console.log("Current block:", blockNumber);

  // ---------------------------------------------------------------
  // 1. FTSO price feeds
  // ---------------------------------------------------------------
  logSection("FTSO Price Feeds (live, on-chain)");
  try {
    const prices = await getFeedPrices(["FLR/USD", "XRP/USD", "BTC/USD"]);
    prices.forEach((p) => {
      console.log(
        `${p.symbol.padEnd(10)} $${p.price.toFixed(4).padEnd(12)} ` +
          `(updated ${p.timestampISO})`
      );
    });
  } catch (err) {
    console.error("Failed to fetch FTSO prices:", err.message);
  }

  // ---------------------------------------------------------------
  // 2. FXRP wallet balance
  // ---------------------------------------------------------------
  logSection("FXRP Wallet Balance");
  let fxrpData;
  try {
    fxrpData = await getFxrpBalance(WATCH_ADDRESS);
    console.log("Token address:", fxrpData.tokenAddress);
    console.log(`Balance: ${fxrpData.balance} ${fxrpData.symbol}`);
  } catch (err) {
    console.error("Failed to fetch FXRP balance:", err.message);
  }

  // ---------------------------------------------------------------
  // 3. USD valuation (combining FXRP balance x XRP/USD price)
  // ---------------------------------------------------------------
  logSection("Portfolio Valuation");
  try {
    const [xrpPrice] = await getFeedPrices(["XRP/USD"]);
    if (fxrpData) {
      const usdValue = fxrpData.balance * xrpPrice.price;
      console.log(`${fxrpData.balance} FXRP x $${xrpPrice.price.toFixed(4)} = $${usdValue.toFixed(2)}`);
    }
  } catch (err) {
    console.error("Failed to compute valuation:", err.message);
  }

  // ---------------------------------------------------------------
  // 4. Redemption info (roadmap placeholder -- see fassets.js comments)
  // ---------------------------------------------------------------
  logSection("Redemption Info (roadmap item)");
  const redemption = await getRedemptionInfo(WATCH_ADDRESS);
  console.log(redemption.note);

  logSection("Done");
}

main().catch((err) => {
  console.error("\nFatal error:", err);
  process.exitCode = 1;
});
