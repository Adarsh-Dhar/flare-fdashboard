import { ethers } from "ethers";
import "dotenv/config";

/**
 * Generates real RedemptionRequested events on Coston2 by calling
 * AssetManager.redeem() against your existing FXRP balance.
 *
 * WHY THIS EXISTS
 * Your dashboard's /api/history/redemptions/:address endpoint scans for
 * RedemptionRequested events. Minting FXRP never emits that event — only
 * an actual redeem() call does. This script performs a small real redeem
 * so that history endpoint has data to show.
 *
 * IMPORTANT — VERIFY BEFORE RUNNING
 * The ABI fragment below reflects the standard FAssets IAssetManager.redeem
 * signature (whole-lot redemption, collateral-reservation-style flow):
 *
 *   function redeem(
 *     uint256 _lots,
 *     string calldata _redeemerUnderlyingAddress,
 *     address payable _executor
 *   ) external payable returns (uint256 _redeemedAmountUBA)
 *
 * Do NOT trust this blind. Confirm it against the real interface before
 * spending testnet gas:
 *   node_modules/@flarelabs/fasset/artifacts/contracts/userInterfaces/IAssetManager.sol/IAssetManager.json
 * (after `npm install @flarelabs/fasset --save-dev`)
 * If the ABI here is stale, this will revert — check that first, it's
 * cheaper than debugging a failed tx.
 */

const RPC_URL = process.env.COSTON2_RPC_URL || "https://coston2-api.flare.network/ext/C/rpc";
const CHAIN_ID = 114;
const PRIVATE_KEY = process.env.PRIVATE_KEY;

// Flare Contract Registry — same fixed address on every Flare network.
const CONTRACT_REGISTRY_ADDRESS = "0xaD67FE66660Fb8dFE9d6b1b4240d8650e30F6019";
const CONTRACT_REGISTRY_ABI = [
  "function getContractAddressByName(string _name) view returns (address)",
];

// Minimal ERC20 fragment for balance check + approve.
const ERC20_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
];

// AssetManager fragment: read-only settings you already use, plus the
// redeem() write call this script needs. VERIFY the redeem() signature
// per the comment above before trusting this.
const ASSET_MANAGER_ABI = [
  "function fAsset() view returns (address)",
  "function getSettings() view returns (tuple(uint256 assetManagerFactoryAddress, uint256 assetDecimals, uint256 lotSizeAMG, uint256 assetMintingGranularityUBA, uint256 redemptionFeeBIPS, uint256 collateralReservationFeeBIPS) settings)",
  "function minimumRedeemAmountUBA() view returns (uint256)",
  "function redeem(uint256 _lots, string _redeemerUnderlyingAddress, address _executor) payable returns (uint256)",
];

async function main() {
  if (!PRIVATE_KEY) {
    console.error("PRIVATE_KEY not found in .env");
    return;
  }

  // A valid XRPL TESTNET address to receive the redeemed FTestXRP.
  // Get one from https://xrpl.org/xrp-testnet-faucet.html if you don't
  // have one — it must be a real testnet XRPL address, not a placeholder,
  // or the redemption will fail validation.
  const REDEEMER_XRPL_ADDRESS = process.env.REDEEMER_XRPL_ADDRESS;
  if (!REDEEMER_XRPL_ADDRESS) {
    console.error("Set REDEEMER_XRPL_ADDRESS in .env to a testnet XRPL address.");
    return;
  }

  const provider = new ethers.JsonRpcProvider(RPC_URL, CHAIN_ID);
  const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
  console.log(`Wallet: ${wallet.address}`);

  // 1. Resolve the FXRP AssetManager address dynamically, same as your
  //    backend's registry.js does — never hardcode this, it differs by
  //    network and can change on upgrade.
  const registry = new ethers.Contract(CONTRACT_REGISTRY_ADDRESS, CONTRACT_REGISTRY_ABI, provider);
  const assetManagerAddress = await registry.getContractAddressByName("AssetManagerFXRP");
  console.log(`AssetManager: ${assetManagerAddress}`);

  const assetManager = new ethers.Contract(assetManagerAddress, ASSET_MANAGER_ABI, wallet);
  const fxrpAddress = await assetManager.fAsset();
  const fxrp = new ethers.Contract(fxrpAddress, ERC20_ABI, wallet);

  // 2. Check you actually have enough FXRP for at least 1 lot.
  const decimals = await fxrp.decimals();
  const balance = await fxrp.balanceOf(wallet.address);
  console.log(`FXRP balance: ${ethers.formatUnits(balance, decimals)}`);

  const minRedeemUBA = await assetManager.minimumRedeemAmountUBA();
  if (balance < minRedeemUBA) {
    console.error(
      `Balance below minimum redeemable amount (${ethers.formatUnits(minRedeemUBA, decimals)} FXRP). ` +
      `Mint more first, or lower LOTS_TO_REDEEM.`
    );
    return;
  }

  // 3. Redemption is lot-based, not amount-based. Redeem 1 lot to start —
  //    small and cheap, just enough to create a real event.
  const LOTS_TO_REDEEM = 1;

  // 4. FXRP redemption burns your token via the AssetManager, which needs
  //    an allowance first — this is the step that's easy to forget and
  //    causes "transfer amount exceeds allowance" reverts.
  const currentAllowance = await fxrp.allowance(wallet.address, assetManagerAddress);
  if (currentAllowance < balance) {
    console.log("Approving AssetManager to spend FXRP...");
    const approveTx = await fxrp.approve(assetManagerAddress, ethers.MaxUint256);
    await approveTx.wait();
    console.log(`Approved: ${approveTx.hash}`);
  }

  // 5. Fire the redemption. _executor left as your own address with 0
  //    value — meaning you're not paying a third party to finalize it,
  //    you'll rely on the agent's normal payment + proof flow instead.
  console.log(`Redeeming ${LOTS_TO_REDEEM} lot(s) to ${REDEEMER_XRPL_ADDRESS}...`);
  const redeemTx = await assetManager.redeem(
    LOTS_TO_REDEEM,
    REDEEMER_XRPL_ADDRESS,
    ethers.ZeroAddress,
    { value: 0 }
  );
  const receipt = await redeemTx.wait();
  console.log(`Redemption tx confirmed: ${receipt.hash}`);
  console.log(`Check it on your dashboard: /api/history/redemptions/${wallet.address}`);
  console.log(`Or on the explorer: https://coston2-explorer.flare.network/tx/${receipt.hash}`);

  console.log("\nNote: this only creates the RedemptionRequested event.");
  console.log("The agent still has to pay you real FTestXRP on the XRPL and prove it");
  console.log("before the redemption is fully 'confirmed'. For your demo, the request");
  console.log("event alone is usually enough — but if you want a completed pair,");
  console.log("re-run this a day before recording so the agent has time to pay out.");
}

main().catch((err) => {
  console.error("Redemption failed:", err.message);
  console.error("If this is a revert, first check the redeem() ABI against the real");
  console.error("IAssetManager interface (see comment at top of this file) before retrying.");
});
