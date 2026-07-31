import { Router } from "express";
import { ethers } from "ethers";
import { getFlrBalance, getFxrpBalance } from "../services/fassets.js";
import { getFeedPrices } from "../services/ftso.js";

const router = Router();

/**
 * GET /api/wallet/:address
 * Returns FLR (native) + FXRP (ERC-20) balances for the given address,
 * plus a USD valuation using live FTSO prices.
 *
 * Example:
 *   GET /api/wallet/0xAbCd...
 */
router.get("/:address", async (req, res, next) => {
  try {
    const { address } = req.params;

    if (!ethers.isAddress(address)) {
      return res.status(400).json({ ok: false, error: "Invalid Ethereum address." });
    }

    // Fetch balances and prices concurrently
    const [flrData, fxrpData, prices] = await Promise.all([
      getFlrBalance(address),
      getFxrpBalance(address),
      getFeedPrices(["FLR/USD", "XRP/USD"]),
    ]);

    const flrPrice = prices.find((p) => p.symbol === "FLR/USD")?.price ?? null;
    const xrpPrice = prices.find((p) => p.symbol === "XRP/USD")?.price ?? null;

    const flrUsd = flrPrice != null ? flrData.balance * flrPrice : null;
    const fxrpUsd = xrpPrice != null ? fxrpData.balance * xrpPrice : null;
    const totalUsd =
      flrUsd != null && fxrpUsd != null ? flrUsd + fxrpUsd : null;

    res.json({
      ok: true,
      data: {
        address,
        flr: {
          ...flrData,
          priceUsd: flrPrice,
          valueUsd: flrUsd,
        },
        fxrp: {
          ...fxrpData,
          priceUsd: xrpPrice,
          valueUsd: fxrpUsd,
        },
        totalUsd,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/wallet/:address/flr
 * Returns only the native FLR balance.
 */
router.get("/:address/flr", async (req, res, next) => {
  try {
    const { address } = req.params;
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ ok: false, error: "Invalid Ethereum address." });
    }
    const data = await getFlrBalance(address);
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/wallet/:address/fxrp
 * Returns only the FXRP ERC-20 balance.
 */
router.get("/:address/fxrp", async (req, res, next) => {
  try {
    const { address } = req.params;
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ ok: false, error: "Invalid Ethereum address." });
    }
    const data = await getFxrpBalance(address);
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
});

export default router;
