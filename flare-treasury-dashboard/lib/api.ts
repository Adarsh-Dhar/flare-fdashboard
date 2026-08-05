import {
  PortfolioData,
  PriceData,
  ProtocolSettings,
  HistoryData,
  NetworkInfo,
  RedemptionEstimate,
} from './types'

// ---------------------------------------------------------------------------
// Base URL — set via NEXT_PUBLIC_API_URL in .env.local
// Falls back to localhost:4000 (backend) so local dev works without any env file.
// ---------------------------------------------------------------------------
const API_BASE =
  typeof window !== 'undefined'
    ? (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api')
    : (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api')

// ---------------------------------------------------------------------------
// Core fetch helper
// Throws on non-2xx responses so callers can handle errors explicitly.
// ---------------------------------------------------------------------------
async function apiFetch<T>(path: string): Promise<T> {
  const url = `${API_BASE}${path}`
  const res = await fetch(url, {
    // ISR-friendly: Next.js will revalidate stale data every 15s
    next: { revalidate: 15 },
  })

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText)
    throw new Error(`API ${url} → ${res.status}: ${text}`)
  }

  const json = await res.json()
  // All backend responses are { ok: true, data: ... } or { ok: false, error: ... }
  if (!json.ok) throw new Error(json.error ?? 'Unknown API error')
  return json.data as T
}

// ---------------------------------------------------------------------------
// PRICES  —  GET /api/prices
// ---------------------------------------------------------------------------

/**
 * Fetch all live FTSO prices (FLR, XRP, BTC, ETH, SOL).
 * Returns an empty array on error — the UI shows stale data gracefully.
 */
export async function getPrices(): Promise<PriceData[]> {
  try {
    return await apiFetch<PriceData[]>('/prices')
  } catch (err) {
    console.error('[api] getPrices:', err)
    return []
  }
}

/**
 * Fetch a single FTSO price, e.g. "FLR/USD".
 * The backend accepts both "FLRUSD" (slash-free) and "FLR%2FUSD".
 */
export async function getPrice(symbol: string): Promise<PriceData | null> {
  try {
    const slug = symbol.replace('/', '')
    return await apiFetch<PriceData>(`/prices/${slug}`)
  } catch (err) {
    console.error(`[api] getPrice(${symbol}):`, err)
    return null
  }
}

// ---------------------------------------------------------------------------
// WALLET / PORTFOLIO  —  GET /api/wallet/:address
// ---------------------------------------------------------------------------

/**
 * Fetch FLR + FXRP balances with USD valuation for a wallet address.
 * Shapes the response into PortfolioData that all dashboard pages consume.
 */
export async function getPortfolio(address: string): Promise<PortfolioData | null> {
  try {
    const raw = await apiFetch<{
      address: string
      flr: {
        wallet: string
        symbol: string
        decimals: number
        rawBalance: string
        balance: number
        priceUsd: number | null
        valueUsd: number | null
      }
      fxrp: {
        wallet: string
        tokenAddress: string
        symbol: string
        decimals: number
        rawBalance: string
        balance: number
        priceUsd: number | null
        valueUsd: number | null
      }
      totalUsd: number | null
    }>(`/wallet/${address}`)

    // Also fetch prices so the dashboard can render the price sub-table
    const prices = await getPrices()
    const priceMap: Record<string, PriceData> = {}
    prices.forEach((p) => { priceMap[p.symbol] = p })

    // Provide a sentinel price object for symbols we might not have
    const fallbackPrice = (symbol: string): PriceData => ({
      symbol,
      price: 0,
      decimals: 5,
      rawValue: '0',
      timestamp: Math.floor(Date.now() / 1000),
      timestampISO: new Date().toISOString(),
    })

    return {
      address: raw.address,
      network: 'coston2',
      blockNumber: 0,
      totalUsd: raw.totalUsd,
      flr: {
        symbol: raw.flr.symbol,
        balance: raw.flr.balance,
        rawBalance: raw.flr.rawBalance,
        decimals: raw.flr.decimals,
        priceUsd: raw.flr.priceUsd,
        valueUsd: raw.flr.valueUsd,
        usdValue: raw.flr.valueUsd ?? 0,
      },
      fxrp: {
        symbol: raw.fxrp.symbol,
        tokenAddress: raw.fxrp.tokenAddress,
        balance: raw.fxrp.balance,
        rawBalance: raw.fxrp.rawBalance,
        decimals: raw.fxrp.decimals,
        priceUsd: raw.fxrp.priceUsd,
        valueUsd: raw.fxrp.valueUsd,
        usdValue: raw.fxrp.valueUsd ?? 0,
      },
      prices: {
        'FLR/USD': priceMap['FLR/USD'] ?? fallbackPrice('FLR/USD'),
        'XRP/USD': priceMap['XRP/USD'] ?? fallbackPrice('XRP/USD'),
        ...priceMap,
      },
    }
  } catch (err) {
    console.error('[api] getPortfolio:', err)
    return null
  }
}

// ---------------------------------------------------------------------------
// FASSETS PROTOCOL  —  GET /api/fassets/settings
// ---------------------------------------------------------------------------

/**
 * Fetch AssetManager protocol parameters (lot size, fees, liquidation ladder…).
 */
export async function getProtocolSettings(): Promise<ProtocolSettings | null> {
  try {
    const raw = await apiFetch<{
      lotSizeFormatted: number
      minimumRedeemFormatted: number
      redemptionFeePct: number
      redemptionFeeBIPS: number
      collateralReservationFeePct: number
      collateralReservationFeeBIPS: number
      reservationFeeFor1LotFlr: number
      mintingCapFormatted: number | null
      ccbTimeSeconds: number
      liquidationCollateralFactorBIPS: number[]
      availableAgentCount: number
    }>('/fassets/settings')

    return {
      lotSizeXrp: raw.lotSizeFormatted,
      minimumRedeemXrp: raw.minimumRedeemFormatted,
      redemptionFeePct: raw.redemptionFeePct,
      redemptionFeeBIPS: raw.redemptionFeeBIPS,
      collateralReservationFeePct: raw.collateralReservationFeePct,
      collateralReservationFeeBIPS: raw.collateralReservationFeeBIPS,
      reservationFeeFor1LotFlr: raw.reservationFeeFor1LotFlr,
      mintingCapXrp: raw.mintingCapFormatted,
      ccbTimeSeconds: raw.ccbTimeSeconds,
      liquidationStepsBIPS: raw.liquidationCollateralFactorBIPS,
      availableAgentCount: raw.availableAgentCount,
    }
  } catch (err) {
    console.error('[api] getProtocolSettings:', err)
    return null
  }
}

/**
 * Estimate the mechanics/cost of redeeming a given amount of FXRP.
 * Unlike the other helpers above, this one rethrows on error instead of
 * swallowing it — the redemption calculator is an interactive form and
 * needs to surface validation errors (e.g. "amount must be positive")
 * to the user rather than fail silently.
 */
export async function getRedemptionEstimate(
  amountXrp: number
): Promise<RedemptionEstimate> {
  return apiFetch<RedemptionEstimate>(
    `/fassets/redemption-estimate?amount=${encodeURIComponent(amountXrp)}` 
  )
}

// ---------------------------------------------------------------------------
// HISTORY  —  GET /api/history/:address?lookback=10000
// ---------------------------------------------------------------------------

/**
 * Fetch mint and redemption history for a wallet.
 * @param lookback  How many blocks back to scan (default 10 000, max 50 000)
 */
export async function getHistory(
  address: string,
  lookback: number = 10_000
): Promise<HistoryData | null> {
  try {
    return await apiFetch<HistoryData>(
      `/history/${address}?lookback=${lookback}`
    )
  } catch (err) {
    console.error('[api] getHistory:', err)
    return null
  }
}

/**
 * Fetch only global mint events (not wallet-specific).
 */
export async function getMints(lookback: number = 10_000) {
  try {
    const result = await apiFetch<{ count: number; data: HistoryData['mints'] }>(
      `/history/mints?lookback=${lookback}`
    )
    return result
  } catch (err) {
    console.error('[api] getMints:', err)
    return null
  }
}

// ---------------------------------------------------------------------------
// NETWORK INFO  —  GET /api/network
// ---------------------------------------------------------------------------

/**
 * Fetch network metadata: chain name, chain ID, RPC URL, current block.
 */
export async function getNetwork(): Promise<NetworkInfo | null> {
  try {
    return await apiFetch<NetworkInfo>('/network')
  } catch (err) {
    console.error('[api] getNetwork:', err)
    return null
  }
}

// ---------------------------------------------------------------------------
// SUMMARY  —  GET /api/summary/:address  (all-in-one)
// ---------------------------------------------------------------------------

/**
 * Single round-trip that fetches everything the dashboard needs.
 * Useful for the overview page where you want to avoid waterfall fetches.
 */
export async function getSummary(address: string, lookback: number = 10_000) {
  try {
    return await apiFetch<{
      fetchedAt: string
      network: NetworkInfo
      prices: PriceData[]
      wallet: {
        address: string
        flr: { balance: number; priceUsd: number | null; valueUsd: number | null }
        fxrp: {
          balance: number
          tokenAddress: string
          symbol: string
          priceUsd: number | null
          valueUsd: number | null
        }
        totalUsd: number | null
      }
      protocol: {
        lotSizeXrp: number
        redemptionFeePct: number
        collateralReservationFeePct: number
        mintingCap: number | 'unlimited'
        availableAgents: number
        ccbTimeSeconds: number
        liquidationStepsBIPS: number[]
      }
      history: {
        fromBlock: number
        toBlock: number
        lookbackBlocks: number
        mintCount: number
        redemptionCount: number
        mints: HistoryData['mints']
        redemptions: HistoryData['redemptions']
      }
    }>(`/summary/${address}?lookback=${lookback}`)
  } catch (err) {
    console.error('[api] getSummary:', err)
    return null
  }
}
