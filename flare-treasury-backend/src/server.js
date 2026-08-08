import "dotenv/config";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";

import pricesRouter   from "./routes/prices.js";
import walletRouter   from "./routes/wallet.js";
import fassetsRouter  from "./routes/fassets.js";
import historyRouter  from "./routes/history.js";
import summaryRouter  from "./routes/summary.js";
import networkRouter  from "./routes/network.js";

const app = express();
const PORT = process.env.PORT || 4000;

// Trust proxy for Render reverse proxy
app.set("trust proxy", 1);

// ── CORS ────────────────────────────────────────────────────────────────────
// Accept requests from the Next.js dev server (3001 / any port) and
// any deployed frontend domain(s) set via FRONTEND_URL env var.
// FRONTEND_URL supports a comma-separated list so you can allow a Vercel
// preview URL alongside a custom domain, e.g.:
//   FRONTEND_URL=https://yourapp.vercel.app,https://yourdomain.com
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:3002",
  "https://flare-fdashboard.vercel.app",
  ...(process.env.FRONTEND_URL || "").split(",").map((s) => s.trim()).filter(Boolean),
].filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow server-to-server (no Origin header) and listed origins
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin ${origin} not allowed`));
    },
    methods: ["GET"],
  })
);

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(express.json());

// ── Rate limiting ───────────────────────────────────────────────────────────
// Protects against a runaway frontend loop (or anything else) hammering the
// API and, indirectly, the underlying RPC provider. 60 req/min/IP is
// generous for a dashboard that polls every 30s but tight enough to stop
// abuse.
app.use(
  rateLimit({
    windowMs: 60_000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: "Too many requests, slow down." },
  })
);

// ── Routes ──────────────────────────────────────────────────────────────────
app.use("/api/prices",   pricesRouter);
app.use("/api/wallet",   walletRouter);
app.use("/api/fassets",  fassetsRouter);
app.use("/api/history",  historyRouter);
app.use("/api/summary",  summaryRouter);
app.use("/api/network",  networkRouter);

// ── Health check ────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

// ── 404 ─────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ ok: false, error: "Route not found." });
});

// ── Global error handler ────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error("[error]", err.message);
  res.status(500).json({ ok: false, error: err.message });
});

// ── Start ───────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\nFlare Treasury API running on http://localhost:${PORT}`);
  console.log("\nAvailable routes:");
  console.log("  GET /health");
  console.log("  GET /api/network");
  console.log("  GET /api/prices");
  console.log("  GET /api/prices/:symbol          (e.g. FLRUSD or FLR%2FUSD)");
  console.log("  GET /api/wallet/:address");
  console.log("  GET /api/wallet/:address/flr");
  console.log("  GET /api/wallet/:address/fxrp");
  console.log("  GET /api/fassets/settings");
  console.log("  GET /api/fassets/token");
  console.log("  GET /api/fassets/redemption-estimate?amount=123.45");
  console.log("  GET /api/history/:address        (?lookback=10000)");
  console.log("  GET /api/history/mints           (?lookback=10000)");
  console.log("  GET /api/history/redemptions/:address");
  console.log("  GET /api/summary/:address        (?lookback=10000)  ← all-in-one");
});

export default app;