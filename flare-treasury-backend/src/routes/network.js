import { Router } from "express";
import { getProvider } from "../services/registry.js";
import { ACTIVE_NETWORK, NETWORKS } from "../config/index.js";

const router = Router();

/**
 * GET /api/network
 * Returns the active network name, chain ID, RPC URL, and current block number.
 * Used by the dashboard Settings page.
 */
router.get("/", async (_req, res, next) => {
  try {
    const net = NETWORKS[ACTIVE_NETWORK];
    const provider = getProvider();
    const [blockNumber, network] = await Promise.all([
      provider.getBlockNumber(),
      provider.getNetwork(),
    ]);

    res.json({
      ok: true,
      data: {
        name: net.name,
        chainId: Number(network.chainId),
        rpcUrl: net.rpcUrl,
        blockNumber,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
