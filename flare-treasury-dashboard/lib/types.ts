// ---------------------------------------------------------------------------
// Shared types — shaped to match the Express backend response payloads
// ---------------------------------------------------------------------------

export interface TokenInfo {
  symbol: string
  tokenAddress?: string
  balance: number
  usdValue: number | null
}

export interface PriceData {
  symbol: string
  price: number
  decimals: number
  rawValue: string
  timestamp: number
  timestampISO: string
}

export interface PortfolioData {
  address: string
  network: string
  blockNumber: number
  totalUsd: number | null
  flr: {
    symbol: string
    balance: number
    rawBalance: string
    decimals: number
    priceUsd: number | null
    valueUsd: number | null
    usdValue: number | null  // alias kept for page compat
  }
  fxrp: {
    symbol: string
    tokenAddress: string
    balance: number
    rawBalance: string
    decimals: number
    priceUsd: number | null
    valueUsd: number | null
    usdValue: number | null  // alias kept for page compat
  }
  prices: {
    'FLR/USD': PriceData
    'XRP/USD': PriceData
    [key: string]: PriceData
  }
}

export interface ProtocolSettings {
  // Lot / minimum
  lotSizeXrp: number
  minimumRedeemXrp: number
  // Fees
  redemptionFeePct: number
  redemptionFeeBIPS: number
  collateralReservationFeePct: number
  collateralReservationFeeBIPS: number
  reservationFeeFor1LotFlr: number
  // Cap
  mintingCapXrp: number | null
  // Safety
  ccbTimeSeconds: number
  liquidationStepsBIPS: number[]
  // Agents
  availableAgentCount: number
}

export interface RedemptionEstimate {
  amountXrp: number
  lots: number
  meetsMinimum: boolean
  minimumRedeemXrp: number
  lotSizeXrp: number
  redemptionFeeXrp: number
  redemptionFeePct: number
  reservationFeeForEquivalentLotsFlr: number
}

export interface MintRecord {
  type: 'mint'
  blockNumber: number
  txHash: string
  agentVault: string
  collateralReservationId: string
  mintedAmountUBA: string
  agentFeeUBA: string
  poolFeeUBA: string
}

export interface RedemptionRecord {
  type: 'redemption_requested'
  blockNumber: number
  txHash: string
  agentVault: string
  redeemer: string
  requestId: string
  paymentAddress: string
  valueUBA: string
  feeUBA: string
}

export interface HistoryData {
  walletAddress: string
  lookbackBlocks: number
  fromBlock: number
  toBlock: number
  mints: MintRecord[]
  redemptions: RedemptionRecord[]
}

export interface NetworkInfo {
  name: string
  chainId: number
  rpcUrl: string
  blockNumber: number
}
