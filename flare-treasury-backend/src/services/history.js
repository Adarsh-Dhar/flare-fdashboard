import { ethers } from "ethers";
import { getProvider } from "./registry.js";
import { getAssetManagerAddress } from "./fassets.js";
import AssetManagerAbi from "../abis/AssetManager.json" with { type: "json" };
import { withRetry } from "../utils/retry.js";

// ---------------------------------------------------------------------------
// Historical event log fetching via eth_getLogs (Option A from the spec).
// No indexer or paid API required — pure RPC.
//
// Flare RPCs cap the block range per getLogs call to ~2000 blocks to prevent
// timeouts. We chunk large ranges automatically and merge the results.
// ---------------------------------------------------------------------------

const CHUNK_SIZE = 25; // Coston2 RPC caps eth_getLogs at 30 blocks per request

/**
 * Split a [fromBlock, toBlock] range into chunks of at most CHUNK_SIZE.
 */
function blockRanges(from, to) {
  const ranges = [];
  for (let start = from; start <= to; start += CHUNK_SIZE) {
    ranges.push({ from: start, to: Math.min(start + CHUNK_SIZE - 1, to) });
  }
  return ranges;
}

/**
 * Fetch all logs matching a filter across a potentially large block range,
 * splitting into CHUNK_SIZE chunks to respect RPC limits.
 * Uses sequential batching to avoid overwhelming the RPC with parallel requests.
 * This is the call site most likely to flake (dozens of getLogs calls per
 * request), so each individual call is retried with backoff before the
 * whole request is allowed to fail.
 */
async function getLogsChunked(provider, filter, fromBlock, toBlock) {
  const ranges = blockRanges(fromBlock, toBlock);
  const results = [];
  // Process in batches of 10 parallel requests to avoid RPC rate limits
  const BATCH_SIZE = 10;
  for (let i = 0; i < ranges.length; i += BATCH_SIZE) {
    const batch = ranges.slice(i, i + BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map((r) =>
        withRetry(() => provider.getLogs({ ...filter, fromBlock: r.from, toBlock: r.to }))
      )
    );
    results.push(...batchResults.flat());
  }
  return results;
}

/**
 * Decode MintingExecuted events where the wallet received minted FXRP.
 *
 * Because the minter address is not indexed in MintingExecuted (only
 * agentVault and collateralReservationId are), we can't filter by wallet
 * directly. Instead we fetch ALL MintingExecuted events and return them —
 * for a hackathon demo this is fine over a short window (last N blocks).
 * A production build would add a subgraph index to make this O(1).
 *
 * @param {number} lookbackBlocks  How many blocks back to search (default: 10 000)
 */
export async function getMintEvents(lookbackBlocks = 500) {
  const provider = getProvider();
  const assetManagerAddress = await getAssetManagerAddress();
  const iface = new ethers.Interface(AssetManagerAbi);

  const toBlock = await provider.getBlockNumber();
  const fromBlock = Math.max(0, toBlock - lookbackBlocks);

  const topic = iface.getEvent("MintingExecuted").topicHash;

  const logs = await getLogsChunked(
    provider,
    { address: assetManagerAddress, topics: [topic] },
    fromBlock,
    toBlock
  );

  return logs.map((log) => {
    const parsed = iface.parseLog(log);
    return {
      type: "mint",
      blockNumber: log.blockNumber,
      txHash: log.transactionHash,
      agentVault: parsed.args.agentVault,
      collateralReservationId: parsed.args.collateralReservationId.toString(),
      mintedAmountUBA: parsed.args.mintedAmountUBA.toString(),
      agentFeeUBA: parsed.args.agentFeeUBA.toString(),
      poolFeeUBA: parsed.args.poolFeeUBA.toString(),
    };
  });
}

/**
 * Decode RedemptionRequested events initiated by a specific wallet address.
 *
 * `redeemer` IS an indexed topic on RedemptionRequested, so we can filter
 * directly — this is efficient and doesn't over-fetch.
 *
 * @param {string} walletAddress   The redeemer address to filter by
 * @param {number} lookbackBlocks  How many blocks back to search (default: 10 000)
 */
export async function getRedemptionEvents(walletAddress, lookbackBlocks = 500) {
  const provider = getProvider();
  const assetManagerAddress = await getAssetManagerAddress();
  const iface = new ethers.Interface(AssetManagerAbi);

  const toBlock = await provider.getBlockNumber();
  const fromBlock = Math.max(0, toBlock - lookbackBlocks);

  const eventFragment = iface.getEvent("RedemptionRequested");
  const eventTopic = eventFragment.topicHash;

  // redeemer is the 2nd indexed param (topic[2])
  const redeemerTopic = ethers.zeroPadValue(walletAddress.toLowerCase(), 32);

  const logs = await getLogsChunked(
    provider,
    {
      address: assetManagerAddress,
      topics: [eventTopic, null, redeemerTopic],
    },
    fromBlock,
    toBlock
  );

  return logs.map((log) => {
    const parsed = iface.parseLog(log);
    return {
      type: "redemption_requested",
      blockNumber: log.blockNumber,
      txHash: log.transactionHash,
      agentVault: parsed.args.agentVault,
      redeemer: parsed.args.redeemer,
      requestId: parsed.args.requestId.toString(),
      paymentAddress: parsed.args.paymentAddress,
      valueUBA: parsed.args.valueUBA.toString(),
      feeUBA: parsed.args.feeUBA.toString(),
    };
  });
}

/**
 * Fetch both mint and redemption history for a wallet in one call.
 * Returns { mints, redemptions, fromBlock, toBlock, lookbackBlocks }.
 */
export async function getWalletHistory(walletAddress, lookbackBlocks = 500) {
  const provider = getProvider();
  const toBlock = await provider.getBlockNumber();
  const fromBlock = Math.max(0, toBlock - lookbackBlocks);

  // Mint events are global (not filterable by wallet), redemption events
  // are wallet-specific. Run both fetches concurrently.
  const [mints, redemptions] = await Promise.all([
    getMintEvents(lookbackBlocks),
    getRedemptionEvents(walletAddress, lookbackBlocks),
  ]);

  return {
    walletAddress,
    lookbackBlocks,
    fromBlock,
    toBlock,
    mints,
    redemptions,
  };
}
