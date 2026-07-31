import { Router } from "express";
import { getFeedPrices, getFeedPrice } from "../services/ftso.js";

const router = Router();

const ALL_SYMBOLS = ["FLR/USD", "XRP/USD", "BTC/USD", "ETH/USD", "SOL/USD"];

/**
 * GET /api/prices
 * Returns live FTSO prices for all supported feed symbols.
 */
router.get("/", async (_req, res, next) => {
  try {
    const prices = await getFeedPrices(ALL_SYMBOLS);
    res.json({ ok: true, data: prices });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/prices/:symbol
 * Returns the live FTSO price for a single symbol, e.g. FLR%2FUSD or FLRUSD.
 * Accepts both "FLR/USD" (URL-encoded) and "FLRUSD" (slash-free).
 *
 * Examples:
 *   GET /api/prices/FLR%2FUSD
 *   GET /api/prices/FLRUSD
 */
router.get("/:symbol", async (req, res, next) => {
  try {
    // Allow both "FLRUSD" and "FLR%2FUSD" → normalise to "FLR/USD"
    let symbol = decodeURIComponent(req.params.symbol).toUpperCase();
    if (!symbol.includes("/")) {
      // Insert slash before "USD" / "EUR" etc. — handles 6-char pairs like "FLRUSD"
      symbol = symbol.slice(0, -3) + "/" + symbol.slice(-3);
    }

    if (!ALL_SYMBOLS.includes(symbol)) {
      return res.status(404).json({
        ok: false,
        error: `Unknown symbol "${symbol}". Supported: ${ALL_SYMBOLS.join(", ")}`,
      });
    }

    const price = await getFeedPrice(symbol);
    res.json({ ok: true, data: price });
  } catch (err) {
    next(err);
  }
});

export default router;
