import express from 'express'
import cors from 'cors'
import { ethers } from 'ethers'
import dotenv from 'dotenv'

dotenv.config()

const app = express()

// Enable CORS for frontend
app.use(cors())
app.use(express.json())

// ===== Configuration =====
const NETWORKS = {
  mainnet: {
    name: 'Flare Mainnet',
    rpcUrl: 'https://flare-api.flare.network/ext/C/rpc',
    registryAddress: '0xaD67FE66660FB8d5e5b8136f8038aeb6d94EC430',
  },
  coston2: {
    name: 'Coston2 Testnet',
    rpcUrl: 'https://coston2-api.flare.network/ext/C/rpc',
    registryAddress: '0xD39cFbB0122483847A1d30e347Df1CF3137503d7',
  },
}

const REGISTRY_NAMES = {
  FTSO_V2: 'FtsoV2',
  FXRP: 'FXRP',
  ASSET_MANAGER: 'AssetManager',
}

const FEED_IDS = {
  'FLR/USD': '0x4652522f555344',
  'XRP/USD': '0x5852502f555344',
  'BTC/USD': '0x4254432f555344',
}

let providerCache = {}
let contractCache = {}

function getProvider(network) {
  if (!providerCache[network]) {
    const net = NETWORKS[network]
    providerCache[network] = new ethers.JsonRpcProvider(net.rpcUrl)
  }
  return providerCache[network]
}

// ===== Health Check =====
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// ===== Get FTSO Prices =====
app.get('/api/ftso-prices', async (req, res) => {
  try {
    const { network = 'coston2', feeds = 'FLR/USD,XRP/USD,BTC/USD' } = req.query
    const feedList = (feeds || '').split(',').filter(Boolean)

    if (!NETWORKS[network]) {
      return res.status(400).json({ error: 'Invalid network' })
    }

    if (feedList.length === 0) {
      return res.status(400).json({ error: 'No feeds specified' })
    }

    const provider = getProvider(network)
    const net = NETWORKS[network]

    // Get registry contract to resolve FTSO_V2 address
    const registryAbi = [
      'function getContractAddressByName(string memory _name) external view returns (address)',
    ]
    const registry = new ethers.Contract(net.registryAddress, registryAbi, provider)

    const ftsoV2Address = await registry.getContractAddressByName(REGISTRY_NAMES.FTSO_V2)

    // FtsoV2 ABI (minimal)
    const ftsoV2Abi = [
      'function getFeedById(bytes32 _feedId) external view returns (uint256 value, uint8 decimals, uint64 timestamp)',
    ]
    const ftsoV2 = new ethers.Contract(ftsoV2Address, ftsoV2Abi, provider)

    const prices = []
    for (const feedSymbol of feedList) {
      const feedId = FEED_IDS[feedSymbol]
      if (!feedId) {
        continue
      }

      const [value, decimals, timestamp] = await ftsoV2.getFeedById(feedId)
      const price = Number(value) / Math.pow(10, Number(decimals))

      prices.push({
        symbol: feedSymbol,
        price: Number(price.toFixed(8)),
        decimals: Number(decimals),
        rawValue: value.toString(),
        timestamp: Number(timestamp),
        timestampISO: new Date(Number(timestamp) * 1000).toISOString(),
      })
    }

    res.json({ network, prices, timestamp: new Date().toISOString() })
  } catch (err) {
    console.error('FTSO error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ===== Get FXRP Balance =====
app.get('/api/fxrp-balance', async (req, res) => {
  try {
    const { network = 'coston2', address } = req.query

    if (!NETWORKS[network]) {
      return res.status(400).json({ error: 'Invalid network' })
    }

    if (!address || !ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Invalid address' })
    }

    const provider = getProvider(network)
    const net = NETWORKS[network]

    // Get FXRP token address from registry
    const registryAbi = [
      'function getContractAddressByName(string memory _name) external view returns (address)',
    ]
    const registry = new ethers.Contract(net.registryAddress, registryAbi, provider)
    const fxrpAddress = await registry.getContractAddressByName(REGISTRY_NAMES.FXRP)

    // Get balance
    const erc20Abi = ['function balanceOf(address account) external view returns (uint256)', 'function decimals() external view returns (uint8)', 'function symbol() external view returns (string)']
    const fxrpToken = new ethers.Contract(fxrpAddress, erc20Abi, provider)

    const [balanceRaw, decimals, symbol] = await Promise.all([
      fxrpToken.balanceOf(address),
      fxrpToken.decimals(),
      fxrpToken.symbol(),
    ])

    const balance = Number(balanceRaw) / Math.pow(10, Number(decimals))

    res.json({
      network,
      address,
      tokenAddress: fxrpAddress,
      symbol,
      balance: Number(balance.toFixed(8)),
      balanceRaw: balanceRaw.toString(),
      decimals: Number(decimals),
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    console.error('FXRP error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ===== Get Portfolio (combined balance + prices) =====
app.get('/api/portfolio', async (req, res) => {
  try {
    const { network = 'coston2', address } = req.query

    if (!NETWORKS[network]) {
      return res.status(400).json({ error: 'Invalid network' })
    }

    if (!address || !ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Invalid address' })
    }

    // Get prices
    const pricesFetch = await fetch(`http://localhost:4000/api/ftso-prices?network=${network}&feeds=FLR/USD,XRP/USD,BTC/USD`)
    const pricesData = await pricesFetch.json()

    // Get FXRP balance
    const balanceFetch = await fetch(`http://localhost:4000/api/fxrp-balance?network=${network}&address=${address}`)
    const balanceData = await balanceFetch.json()

    if (balanceData.error || pricesData.error) {
      throw new Error(balanceData.error || pricesData.error)
    }

    // Calculate portfolio
    const xrpPrice = pricesData.prices.find((p) => p.symbol === 'XRP/USD')?.price || 0
    const flrPrice = pricesData.prices.find((p) => p.symbol === 'FLR/USD')?.price || 0

    const fxrpUsdValue = balanceData.balance * xrpPrice

    res.json({
      network,
      address,
      fxrpBalance: balanceData.balance,
      fxrpUsdValue: Number(fxrpUsdValue.toFixed(2)),
      xrpPrice,
      flrPrice,
      prices: pricesData.prices,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    console.error('Portfolio error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ===== Mock Protocol Data =====
app.get('/api/protocol-data', (req, res) => {
  const { network = 'coston2' } = req.query

  res.json({
    network,
    lotSize: 20000,
    mintingFee: 0.5,
    redemptionFee: 0.5,
    collateralizationBandwidthHours: 12,
    availableAgents: 8,
    totalCollateral: 185234500,
    minCollateralRatio: 1.6,
    ccbTime: 12,
    timestamp: new Date().toISOString(),
  })
})

// ===== Mock History Data =====
app.get('/api/history', (req, res) => {
  const { network = 'coston2', type = 'all' } = req.query

  const mockHistory = {
    network,
    redemptions: [
      {
        hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        blockNumber: 5234567,
        timestamp: Date.now() - 86400000,
        type: 'REDEMPTION',
        amount: 50000,
        status: 'completed',
      },
      {
        hash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
        blockNumber: 5234500,
        timestamp: Date.now() - 172800000,
        type: 'REDEMPTION',
        amount: 75000,
        status: 'completed',
      },
    ],
    mints: [
      {
        hash: '0xfedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210',
        blockNumber: 5234456,
        timestamp: Date.now() - 345600000,
        type: 'MINT',
        amount: 100000,
        status: 'completed',
      },
      {
        hash: '0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
        blockNumber: 5234400,
        timestamp: Date.now() - 604800000,
        type: 'MINT',
        amount: 120000,
        status: 'completed',
      },
    ],
    timestamp: new Date().toISOString(),
  }

  if (type === 'redemptions') {
    return res.json({ ...mockHistory, mints: [] })
  }
  if (type === 'mints') {
    return res.json({ ...mockHistory, redemptions: [] })
  }

  res.json(mockHistory)
})

// ===== Start Server =====
const PORT = process.env.PORT || 4000
app.listen(PORT, () => {
  console.log(`Flare Treasury Backend API running on http://localhost:${PORT}`)
  console.log(`Available endpoints:`)
  console.log(`  GET /api/health`)
  console.log(`  GET /api/ftso-prices?network=coston2&feeds=FLR/USD,XRP/USD,BTC/USD`)
  console.log(`  GET /api/fxrp-balance?network=coston2&address=0x...`)
  console.log(`  GET /api/portfolio?network=coston2&address=0x...`)
  console.log(`  GET /api/protocol-data?network=coston2`)
  console.log(`  GET /api/history?network=coston2&type=all|redemptions|mints`)
})
