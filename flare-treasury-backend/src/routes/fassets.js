import { Router } from "express";
import {
  getAssetManagerSettings,
  getFxrpTokenAddress,
  getRedemptionEstimate,
} from "../services/fassets.js";

const router = Router();

/**
 * GET /api/fassets/settings
 * Returns all FAssets protocol parameters from AssetManager.getSettings():
 * lot size, fees, minting cap, liquidation ladder, CCB time, etc.
 */
router.get("/settings", async (_req, res, next) => {
  try {
    const settings = await getAssetManagerSettings();
    res.json({ ok: true, data: settings });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/fassets/token
 * Returns the on-chain address of the FXRP ERC-20 token contract.
 */
router.get("/token", async (_req, res, next) => {
  try {
    const tokenAddress = await getFxrpTokenAddress();
    res.json({ ok: true, data: { tokenAddress } });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/fassets/redemption-estimate?amount=123.45
 * Estimates the lots needed, redemption fee, and reservation-fee reference
 * for redeeming a given amount of FXRP back to XRP.
 */
router.get("/redemption-estimate", async (req, res, next) => {
  try {
    const amount = Number(req.query.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        ok: false,
        error: "Query param 'amount' must be a positive number.",
      });
    }
    const estimate = await getRedemptionEstimate(amount);
    res.json({ ok: true, data: estimate });
  } catch (err) {
    next(err);
  }
});

export default router;
