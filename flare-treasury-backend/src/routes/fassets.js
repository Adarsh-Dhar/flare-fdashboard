import { Router } from "express";
import { getAssetManagerSettings, getFxrpTokenAddress } from "../services/fassets.js";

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

export default router;
