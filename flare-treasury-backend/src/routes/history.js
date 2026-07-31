import { Router } from "express";
import { ethers } from "ethers";
import { getMintEvents, getRedemptionEvents, getWalletHistory } from "../services/history.js";

const router = Router();

const DEFAULT_LOOKBACK = 500;
const MAX_LOOKBACK = 2_000;

function parseLookback(query) {
  const n = parseInt(query?.lookback ?? DEFAULT_LOOKBACK, 10);
  if (isNaN(n) || n < 1) return DEFAULT_LOOKBACK;
  return Math.min(n, MAX_LOOKBACK);
}

/**
 * GET /api/history/mints?lookback=10000
 * Returns all MintingExecuted events in the last N blocks (global, not per wallet).
 */
router.get("/mints", async (req, res, next) => {
  try {
    const lookback = parseLookback(req.query);
    const mints = await getMintEvents(lookback);
    res.json({ ok: true, count: mints.length, lookbackBlocks: lookback, data: mints });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/history/redemptions/:address?lookback=10000
 * Returns RedemptionRequested events initiated by the given wallet.
 */
router.get("/redemptions/:address", async (req, res, next) => {
  try {
    const { address } = req.params;
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ ok: false, error: "Invalid Ethereum address." });
    }
    const lookback = parseLookback(req.query);
    const redemptions = await getRedemptionEvents(address, lookback);
    res.json({
      ok: true,
      count: redemptions.length,
      lookbackBlocks: lookback,
      data: redemptions,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/history/:address?lookback=10000
 * Returns both mint and redemption history for a wallet in one call.
 */
router.get("/:address", async (req, res, next) => {
  try {
    const { address } = req.params;
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ ok: false, error: "Invalid Ethereum address." });
    }
    const lookback = parseLookback(req.query);
    const history = await getWalletHistory(address, lookback);
    res.json({ ok: true, data: history });
  } catch (err) {
    next(err);
  }
});

export default router;
