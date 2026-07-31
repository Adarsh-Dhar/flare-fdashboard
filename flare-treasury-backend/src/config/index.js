import "dotenv/config";

// -----------------------------------------------------------------------
// The ContractRegistry has the SAME address on every Flare network
// (Flare Mainnet, Coston2, Songbird, Coston). This is confirmed directly
// from Flare's own developer docs (dev.flare.network/support/faqs).
// It's the "phone book" contract: you ask it for the current address of
// FtsoV2, AssetManagerFXRP, etc., instead of hardcoding those addresses
// yourself (they can change on upgrades).
// -----------------------------------------------------------------------
export const CONTRACT_REGISTRY_ADDRESS =
  "0xaD67FE66660Fb8dFE9d6b1b4240d8650e30F6019";

// Free, public RPC endpoints, straight from
// https://dev.flare.network/network/overview
export const NETWORKS = {
  mainnet: {
    name: "Flare Mainnet",
    chainId: 14,
    rpcUrl: process.env.MAINNET_RPC_URL || "https://flare-api.flare.network/ext/C/rpc",
    explorer: "https://flare-explorer.flare.network",
  },
  coston2: {
    name: "Flare Testnet Coston2",
    chainId: 114,
    rpcUrl: process.env.COSTON2_RPC_URL || "https://coston2-api.flare.network/ext/C/rpc",
    explorer: "https://coston2-explorer.flare.network",
  },
};

export const ACTIVE_NETWORK = process.env.NETWORK === "mainnet" ? "mainnet" : "coston2";

export const WATCH_ADDRESS = process.env.WATCH_ADDRESS;

export const POLL_INTERVAL_SECONDS = Number(process.env.POLL_INTERVAL_SECONDS || 30);

// -----------------------------------------------------------------------
// FTSOv2 feed IDs. These are fixed, protocol-level identifiers (bytes21)
// documented at https://dev.flare.network/ftso/feeds
// Format: 0x01 + hex(ASCII "SYMBOL/QUOTE") + zero padding to 21 bytes.
// -----------------------------------------------------------------------
export const FEED_IDS = {
  "FLR/USD": "0x01464c522f55534400000000000000000000000000",
  "XRP/USD": "0x015852502f55534400000000000000000000000000",
  "BTC/USD": "0x014254432f55534400000000000000000000000000",
  "ETH/USD": "0x014554482f55534400000000000000000000000000",
  "SOL/USD": "0x01534f4c2f55534400000000000000000000000000",
};

// -----------------------------------------------------------------------
// Registry lookup names. These are the exact string keys the
// ContractRegistry uses internally. "FtsoV2" is confirmed stable across
// Flare's docs. The AssetManager name can vary/evolve as FAssets adds
// more underlying assets (FXRP, FBTC, ...) -- if `AssetManagerFXRP`
// doesn't resolve on your network, run `npm run list-registry` to see
// every name currently registered and pick the right one from there.
// -----------------------------------------------------------------------
export const REGISTRY_NAMES = {
  FTSO_V2: "FtsoV2",
  ASSET_MANAGER_FXRP: "AssetManagerFXRP",
};
