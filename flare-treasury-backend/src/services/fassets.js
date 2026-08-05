import { ethers } from "ethers";
import { getProvider, resolveAddress } from "./registry.js";
import { REGISTRY_NAMES } from "../config/index.js";
import AssetManagerAbi from "../abis/AssetManager.json" with { type: "json" };
import ERC20Abi from "../abis/ERC20.json" with { type: "json" };
import { withRetry } from "../utils/retry.js";
import { cached } from "../utils/cache.js";

const ASSET_MANAGER_SETTINGS_TTL_MS = 60 * 1000; // 60s — protocol params change rarely

let _assetManagerFxrp;
let _fxrpTokenAddress;

async function getAssetManagerFxrp() {
  if (!_assetManagerFxrp) {
    const address = await resolveAddress(REGISTRY_NAMES.ASSET_MANAGER_FXRP);
    _assetManagerFxrp = new ethers.Contract(address, AssetManagerAbi, getProvider());
  }
  return _assetManagerFxrp;
}

/**
 * Returns the AssetManager contract address (useful for event log queries).
 */
export async function getAssetManagerAddress() {
  return resolveAddress(REGISTRY_NAMES.ASSET_MANAGER_FXRP);
}

/**
 * Get the FXRP ERC-20 token address. Looked up dynamically via AssetManager
 * rather than hardcoded — it differs between mainnet/testnet and can change
 * on a FAssets upgrade.
 */
export async function getFxrpTokenAddress() {
  if (!_fxrpTokenAddress) {
    const assetManager = await getAssetManagerFxrp();
    _fxrpTokenAddress = await assetManager.fAsset();
  }
  return _fxrpTokenAddress;
}

/**
 * Native FLR balance for a wallet address.
 * Source: direct eth_getBalance RPC call — no contract needed.
 */
export async function getFlrBalance(walletAddress) {
  const provider = getProvider();
  const rawBalance = await withRetry(() => provider.getBalance(walletAddress));
  const balance = Number(ethers.formatEther(rawBalance));
  return {
    wallet: walletAddress,
    symbol: "FLR",
    decimals: 18,
    rawBalance: rawBalance.toString(),
    balance,
  };
}

/**
 * FXRP ERC-20 balance for a wallet address.
 * Source: balanceOf() on the FXRP token contract (address resolved via AssetManager.fAsset()).
 */
export async function getFxrpBalance(walletAddress) {
  const tokenAddress = await getFxrpTokenAddress();
  const token = new ethers.Contract(tokenAddress, ERC20Abi, getProvider());

  const [rawBalance, decimals, symbol] = await Promise.all([
    withRetry(() => token.balanceOf(walletAddress)),
    withRetry(() => token.decimals()),
    withRetry(() => token.symbol()),
  ]);

  const balance = Number(ethers.formatUnits(rawBalance, decimals));

  return {
    wallet: walletAddress,
    tokenAddress,
    symbol,
    decimals: Number(decimals),
    rawBalance: rawBalance.toString(),
    balance,
  };
}

/**
 * Key FAssets protocol parameters from AssetManager.getSettings().
 *
 * We pull the fields that matter for a treasury dashboard:
 *   - lotSizeUBA          : minimum redemption/minting unit in UBA
 *   - redemptionFeeBIPS   : fee charged on every redemption (basis points)
 *   - collateralReservationFeeBIPS : fee to reserve collateral before minting
 *   - mintingCapAMG       : global minting cap (0 = unlimited)
 *   - assetDecimals       : decimals of the underlying asset (XRP = 6)
 *   - assetMintingGranularityUBA : smallest internal unit (1 AMG in UBA)
 *   - ccbTimeSeconds      : time an agent can stay in CCB before liquidation
 *   - liquidationCollateralFactorBIPS : step-wise liquidation premiums
 *
 * All values are read-only, no transaction needed.
 * Reference: https://dev.flare.network/fassets/reference/IAssetManager
 */
export async function getAssetManagerSettings() {
  return cached("assetManagerSettings", ASSET_MANAGER_SETTINGS_TTL_MS, async () => {
    const assetManager = await getAssetManagerFxrp();
    const s = await withRetry(() => assetManager.getSettings());

    // lotSizeAMG is stored in AMG units; convert to UBA for human readability.
    const lotSizeAMG = BigInt(s.lotSizeAMG);
    const granularityUBA = BigInt(s.assetMintingGranularityUBA);
    const lotSizeUBA = lotSizeAMG * granularityUBA;

    // mintingCapAMG == 0 means no cap.
    const mintingCapAMG = BigInt(s.mintingCapAMG);
    const mintingCapUBA = mintingCapAMG === 0n ? null : mintingCapAMG * granularityUBA;

    const assetDecimals = Number(s.assetDecimals);

    // Minimun redeemable amount (separate getter, more precise than lot size).
    const minRedeemRaw = await withRetry(() => assetManager.minimumRedeemAmountUBA());
    const minRedeemUBA = Number(ethers.formatUnits(minRedeemRaw, assetDecimals));

    // Collateral reservation fee for 1 lot (gives a concrete fee estimate).
    const reservationFeeWei = await withRetry(() => assetManager.collateralReservationFee(1));
    const reservationFeeFlr = Number(ethers.formatEther(reservationFeeWei));

    // Available agent count (first-page query, gives a quick liquidity signal).
    const [, totalAgents] = await withRetry(() => assetManager.getAvailableAgentsList(0, 0));

    return {
      // Lot / unit sizes
      lotSizeUBA: lotSizeUBA.toString(),
      lotSizeFormatted: Number(ethers.formatUnits(lotSizeUBA, assetDecimals)),
      assetDecimals,
      assetMintingGranularityUBA: granularityUBA.toString(),

      // Fees (in basis points; divide by 100 to get %)
      redemptionFeeBIPS: Number(s.redemptionFeeBIPS),
      redemptionFeePct: Number(s.redemptionFeeBIPS) / 100,
      collateralReservationFeeBIPS: Number(s.collateralReservationFeeBIPS),
      collateralReservationFeePct: Number(s.collateralReservationFeeBIPS) / 100,
      reservationFeeFor1LotFlr: reservationFeeFlr,

      // Minimum redemption
      minimumRedeemAmountUBA: minRedeemRaw.toString(),
      minimumRedeemFormatted: minRedeemUBA,

      // Minting cap (null = unlimited)
      mintingCapAMG: mintingCapAMG.toString(),
      mintingCapUBA: mintingCapUBA ? mintingCapUBA.toString() : "unlimited",
      mintingCapFormatted: mintingCapUBA
        ? Number(ethers.formatUnits(mintingCapUBA, assetDecimals))
        : null,

      // Liquidation / safety parameters
      ccbTimeSeconds: Number(s.ccbTimeSeconds),
      liquidationCollateralFactorBIPS: s.liquidationCollateralFactorBIPS.map(Number),
      liquidationFactorVaultCollateralBIPS: s.liquidationFactorVaultCollateralBIPS.map(Number),
      underlyingSecondsForPayment: Number(s.underlyingSecondsForPayment),

      // Agent liquidity signal
      availableAgentCount: Number(totalAgents),
    };
  });
}

/**
 * Kept for backwards-compat with index.js.
 * @deprecated Use getAssetManagerSettings() for real data.
 */
export async function getRedemptionInfo(/* walletAddress */) {
  return {
    note:
      "Deprecated stub — call getAssetManagerSettings() for live redemption " +
      "fee and lot-size data from the AssetManager contract.",
  };
}

/**
 * Estimate the cost/mechanics of redeeming a given amount of FXRP.
 *
 * Reuses the (cached) AssetManager settings for lot size / fee rates, then
 * makes one live call for the collateral reservation fee at the specific
 * lot count implied by `amountXrp` (that fee isn't linear in a way we can
 * safely precompute, since Flare may adjust it live based on FLR price).
 *
 * @param {number} amountXrp  Amount of XRP the user wants to redeem
 */
export async function getRedemptionEstimate(amountXrp) {
  const assetManager = await getAssetManagerFxrp();
  const settings = await getAssetManagerSettings(); // cached, cheap

  const amountUBA = ethers.parseUnits(
    String(amountXrp),
    settings.assetDecimals
  );
  const lotSizeUBA = BigInt(settings.lotSizeUBA);
  const lots =
    lotSizeUBA > 0n
      ? Number((amountUBA + lotSizeUBA - 1n) / lotSizeUBA) // ceil division
      : 0;
  const meetsMinimum = amountUBA >= BigInt(settings.minimumRedeemAmountUBA);

  const redemptionFeeUBA =
    (amountUBA * BigInt(settings.redemptionFeeBIPS)) / 10000n;

  const reservationFeeWei = await withRetry(() =>
    assetManager.collateralReservationFee(lots || 1)
  );

  return {
    amountXrp: Number(amountXrp),
    lots,
    meetsMinimum,
    minimumRedeemXrp: settings.minimumRedeemFormatted,
    lotSizeXrp: settings.lotSizeFormatted,
    redemptionFeeXrp: Number(
      ethers.formatUnits(redemptionFeeUBA, settings.assetDecimals)
    ),
    redemptionFeePct: settings.redemptionFeePct,
    reservationFeeForEquivalentLotsFlr: Number(
      ethers.formatEther(reservationFeeWei)
    ),
  };
}
