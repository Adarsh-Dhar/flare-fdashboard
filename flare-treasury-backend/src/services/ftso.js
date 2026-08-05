import { ethers } from "ethers";
import { getProvider, resolveAddress } from "./registry.js";
import { REGISTRY_NAMES, FEED_IDS } from "../config/index.js";
import FtsoV2Abi from "../abis/FtsoV2.json" with { type: "json" };
import { withRetry } from "../utils/retry.js";
import { cached } from "../utils/cache.js";

const PRICE_TTL_MS = 10 * 1000; // 10s — prices update frequently but a few seconds of staleness is fine

let _ftsoV2;

async function getFtsoV2Contract() {
  if (!_ftsoV2) {
    const address = await resolveAddress(REGISTRY_NAMES.FTSO_V2);
    _ftsoV2 = new ethers.Contract(address, FtsoV2Abi, getProvider());
  }
  return _ftsoV2;
}

/**
 * Fetch the latest price for a single feed, e.g. "XRP/USD".
 * Returns a human-readable number (price already adjusted for decimals).
 *
 * NOTE: On mainnet, FtsoV2Interface's getFeedById is technically "payable"
 * (data providers can be compensated for delivery). A static/read-only
 * call (which is what this function does -- no transaction is sent) works
 * for the vast majority of feeds without needing to send value. If you
 * ever hit a revert here, check the current fee requirements at
 * https://dev.flare.network/ftso/getting-started for the feed you're
 * querying, or use the free TestFtsoV2Interface variant on Coston2 while
 * developing.
 */
export async function getFeedPrice(feedSymbol) {
  const feedId = FEED_IDS[feedSymbol];
  if (!feedId) {
    throw new Error(`Unknown feed symbol "${feedSymbol}". Add it to FEED_IDS in config.`);
  }

  return cached(`price:${feedSymbol}`, PRICE_TTL_MS, async () => {
    const ftsoV2 = await getFtsoV2Contract();

    // staticCall simulates the call without sending a real transaction --
    // this is how you "read" a payable function for free.
    const [value, decimals, timestamp] = await withRetry(() =>
      ftsoV2.getFeedById.staticCall(feedId)
    );

    const price = Number(value) / 10 ** Number(decimals);

    return {
      symbol: feedSymbol,
      price,
      decimals: Number(decimals),
      rawValue: value.toString(),
      timestamp: Number(timestamp),
      timestampISO: new Date(Number(timestamp) * 1000).toISOString(),
    };
  });
}

/**
 * Fetch multiple feeds in one call (cheaper / fewer RPC round trips).
 */
export async function getFeedPrices(feedSymbols) {
  const results = await Promise.all(feedSymbols.map(getFeedPrice));
  return results;
}
