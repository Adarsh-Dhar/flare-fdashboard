import { Router } from "express";
import { ethers } from "ethers";
import { getProvider } from "../services/registry.js";
import { getFeedPrices } from "../services/ftso.js";
import { getFlrBalance, getFxrpBalance, getAssetManagerSettings } from "../services/fassets.js";
import { getWalletHistory } from "../services/history.js";
import { ACTIVE_NETWORK, NETWORKS } from "../config/index.js";

const router = Router();

/**
 * GET /api/summary/:address?lookback=10000
 * One-shot endpoint that returns everything the dashboard needs:
 * network info, prices, wallet balances + USD valuation,
 * FAssets protocol params, and event history.
 */
router.get("/:address", async (req, res, next) => {
  try {
    const { address } = req.params;
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ ok: false, error: "Invalid Ethereum address." });
    }

    const lookback = Math.min(
      parseInt(req.query?.lookback ?? 500, 10) || 500,
      2_000
    );

    const net = NETWORKS[ACTIVE_NETWORK];
    const provider = getProvider();

    // Run everything concurrently
    const [blockNumber, network, prices, flrData, fxrpData, protocol, history] =
      await Promise.all([
        provider.getBlockNumber(),
        provider.getNetwork(),
        getFeedPrices(["FLR/USD", "XRP/USD", "BTC/USD", "ETH/USD", "SOL/USD"]),
        getFlrBalance(address),
        getFxrpBalance(address),
        getAssetManagerSettings(),
        getWalletHistory(address, lookback),
      ]);

    const flrPrice = prices.find((p) => p.symbol === "FLR/USD")?.price ?? null;
    const xrpPrice = prices.find((p) => p.symbol === "XRP/USD")?.price ?? null;
    const flrUsd = flrPrice != null ? flrData.balance * flrPrice : null;
    const fxrpUsd = xrpPrice != null ? fxrpData.balance * xrpPrice : null;

    res.json({
      ok: true,
      data: {
        fetchedAt: new Date().toISOString(),
        network: {
          name: net.name,
          chainId: Number(network.chainId),
          rpcUrl: net.rpcUrl,
          blockNumber,
        },
        prices: prices.map(({ symbol, price, timestampISO }) => ({
          symbol,
          price,
          timestampISO,
        })),
        wallet: {
          address,
          flr: { ...flrData, priceUsd: flrPrice, valueUsd: flrUsd },
          fxrp: { ...fxrpData, priceUsd: xrpPrice, valueUsd: fxrpUsd },
          totalUsd: flrUsd != null && fxrpUsd != null ? flrUsd + fxrpUsd : null,
        },
        protocol: {
          lotSizeXrp: protocol.lotSizeFormatted,
          redemptionFeePct: protocol.redemptionFeePct,
          collateralReservationFeePct: protocol.collateralReservationFeePct,
          mintingCap: protocol.mintingCapFormatted ?? "unlimited",
          availableAgents: protocol.availableAgentCount,
          ccbTimeSeconds: protocol.ccbTimeSeconds,
          liquidationStepsBIPS: protocol.liquidationCollateralFactorBIPS,
        },
        history: {
          fromBlock: history.fromBlock,
          toBlock: history.toBlock,
          lookbackBlocks: lookback,
          mintCount: history.mints.length,
          redemptionCount: history.redemptions.length,
          mints: history.mints,
          redemptions: history.redemptions,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
