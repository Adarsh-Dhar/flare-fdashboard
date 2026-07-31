# API Integration Example

This document shows a complete example of how the frontend connects to the backend.

---

## Example: Dashboard Page

### 1. Page Component (`app/dashboard/page.tsx`)

```typescript
'use client'

import { useEffect, useState } from 'react'
import { getPortfolio } from '@/lib/api'
import { PortfolioData } from '@/lib/types'

export default function Dashboard() {
  // Store portfolio data, loading state, address, and network
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null)
  const [loading, setLoading] = useState(true)
  const [address, setAddress] = useState('0x...')
  const [network, setNetwork] = useState<'mainnet' | 'coston2'>('coston2')

  // 1. Load stored address and network on component mount
  useEffect(() => {
    const storedAddress = localStorage?.getItem('wallet-address')
    const storedNetwork = localStorage?.getItem('network') as 'mainnet' | 'coston2' | null
    if (storedAddress) setAddress(storedAddress)
    if (storedNetwork) setNetwork(storedNetwork)
  }, [])

  // 2. Fetch function - called when component mounts or address/network changes
  const fetchData = async () => {
    setLoading(true)
    try {
      // IMPORTANT: Call API client function with address and network
      const data = await getPortfolio(address, network)
      setPortfolio(data)
    } catch (err) {
      console.error('Failed to load portfolio')
      // Fall back to mock data automatically in getPortfolio()
    } finally {
      setLoading(false)
    }
  }

  // 3. Set up auto-refresh: Fetch on mount and every 30 seconds
  useEffect(() => {
    fetchData() // Fetch immediately on mount
    const interval = setInterval(fetchData, 30000) // Refetch every 30 seconds
    return () => clearInterval(interval) // Clean up interval on unmount
  }, [address, network]) // Re-run when address or network changes

  // 4. Render the dashboard with data
  return (
    <div>
      {loading && !portfolio ? (
        <div>Loading portfolio...</div>
      ) : (
        <div>
          <h1>Portfolio Value: ${portfolio?.totalUsd}</h1>
          <div>FXRP Balance: {portfolio?.fxrp.balance}</div>
          <div>Last Updated: {new Date().toLocaleTimeString()}</div>
        </div>
      )}
    </div>
  )
}
```

### 2. API Client Function (`lib/api.ts`)

```typescript
// This function handles the actual API call
export async function getPortfolio(address: string, network: string = 'coston2'): Promise<PortfolioData> {
  try {
    // Make HTTP request to backend API
    const result = await fetchAPI(`/portfolio?network=${network}&address=${address}`)
    const data = result as any

    // Transform backend response to frontend format
    const xrpPrice = data.xrpPrice || 0
    const flrPrice = data.flrPrice || 0
    const fxrpBalance = data.fxrpBalance || 0
    const fxrpUsdValue = data.fxrpUsdValue || 0

    // Return data in expected format
    return {
      address,
      network,
      blockNumber: 0,
      totalUsd: fxrpUsdValue,
      flr: {
        symbol: 'FLR',
        balance: 0,
        usdValue: 0,
      },
      fxrp: {
        symbol: 'FXRP',
        tokenAddress: '0x0000000000000000000000000000000000000000',
        balance: fxrpBalance,
        usdValue: fxrpUsdValue,
      },
      prices: {
        'FLR/USD': {
          symbol: 'FLR/USD',
          price: flrPrice,
          decimals: 5,
          rawValue: '0',
          timestamp: Math.floor(Date.now() / 1000),
          timestampISO: new Date().toISOString(),
        },
        'XRP/USD': {
          symbol: 'XRP/USD',
          price: xrpPrice,
          decimals: 5,
          rawValue: '0',
          timestamp: Math.floor(Date.now() / 1000),
          timestampISO: new Date().toISOString(),
        },
      },
    }
  } catch {
    // Fall back to mock data if API fails
    return mockPortfolioData(address)
  }
}

// Helper function to make API calls
async function fetchAPI<T>(endpoint: string): Promise<T> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'
  
  const response = await fetch(`${API_URL}${endpoint}`, {
    next: { revalidate: 15 }, // Cache for 15 seconds
  })
  
  if (!response.ok) throw new Error('API error')
  return response.json()
}
```

### 3. Backend Endpoint (`server.js`)

```javascript
// Express endpoint that the frontend calls
app.get('/api/portfolio', async (req, res) => {
  try {
    // Get query parameters from frontend
    const { network = 'coston2', address } = req.query

    // Validate input
    if (!NETWORKS[network]) {
      return res.status(400).json({ error: 'Invalid network' })
    }
    if (!address || !ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Invalid address' })
    }

    // Fetch FTSO prices
    const pricesFetch = await fetch(`http://localhost:4000/api/ftso-prices?network=${network}&feeds=FLR/USD,XRP/USD,BTC/USD`)
    const pricesData = await pricesFetch.json()

    // Fetch FXRP balance
    const balanceFetch = await fetch(`http://localhost:4000/api/fxrp-balance?network=${network}&address=${address}`)
    const balanceData = await balanceFetch.json()

    // Calculate portfolio value
    const xrpPrice = pricesData.prices.find((p) => p.symbol === 'XRP/USD')?.price || 0
    const flrPrice = pricesData.prices.find((p) => p.symbol === 'FLR/USD')?.price || 0
    const fxrpBalance = balanceData.balance || 0
    const fxrpUsdValue = fxrpBalance * xrpPrice

    // Send response back to frontend
    res.json({
      network,
      address,
      fxrpBalance,
      fxrpUsdValue: parseFloat(fxrpUsdValue.toFixed(2)),
      xrpPrice,
      flrPrice,
      prices: pricesData.prices,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    // Send error to frontend
    res.status(500).json({ error: err.message })
  }
})
```

---

## Complete Request-Response Flow

### Step 1: User Visits Dashboard

```
Browser: GET http://localhost:3000/dashboard
```

### Step 2: Component Mounts

```
React: useEffect runs
React: Call fetchData()
React: setLoading(true)
```

### Step 3: Frontend Makes API Call

```typescript
// In lib/api.ts
const response = await fetch(
  'http://localhost:4000/api/portfolio?network=coston2&address=0x1234...'
)
```

**Network Request**:
```
GET http://localhost:4000/api/portfolio?network=coston2&address=0x1234...
```

### Step 4: Backend Receives Request

```javascript
// In server.js
app.get('/api/portfolio', async (req, res) => {
  const network = req.query.network    // "coston2"
  const address = req.query.address    // "0x1234..."
  // ...
})
```

### Step 5: Backend Fetches Data

```javascript
// Query Flare RPC to get prices and balances
const provider = getProvider('coston2')
const balance = await ftsoV2.getFeedById(feedId)
// ... more queries
```

### Step 6: Backend Returns JSON

```json
{
  "network": "coston2",
  "address": "0x1234...",
  "fxrpBalance": 12.5,
  "fxrpUsdValue": 26.81,
  "xrpPrice": 2.145,
  "flrPrice": 0.0235,
  "prices": [...],
  "timestamp": "2026-07-31T21:00:00Z"
}
```

### Step 7: Frontend Receives Response

```javascript
const data = await response.json()
// data = { fxrpBalance: 12.5, fxrpUsdValue: 26.81, ... }
```

### Step 8: Frontend Updates State

```javascript
setPortfolio(data)
setLoading(false)
```

### Step 9: Component Re-renders

```jsx
return (
  <div>
    <h1>Portfolio Value: $26.81</h1>
    <div>FXRP Balance: 12.5</div>
  </div>
)
```

### Step 10: Auto-Refresh

```javascript
// 30 seconds later...
setInterval(() => {
  fetchData() // Start back at Step 2
}, 30000)
```

---

## Key Concepts

### 1. Network Parameter

Every API call includes a network parameter:

```
Frontend → /api/portfolio?network=coston2&address=0x...
Backend → Uses network to pick correct RPC endpoint
```

### 2. Error Handling

If API fails, frontend falls back to mock data:

```typescript
export async function getPortfolio(...) {
  try {
    return await fetchAPI(...)  // Try real API
  } catch {
    return mockPortfolioData()  // Fall back to mock
  }
}
```

### 3. Auto-Refresh

Pages automatically refresh data at set intervals:

```
Dashboard:  30 seconds
Prices:     15 seconds
History:    On address/network change
Protocol:   30 seconds
Settings:   15 seconds
```

### 4. Caching

Responses are cached to reduce unnecessary requests:

```javascript
fetch(url, {
  next: { revalidate: 15 }  // Cache for 15 seconds
})
```

---

## Testing the Integration

### Test 1: Make Direct API Call

```bash
curl "http://localhost:4000/api/portfolio?network=coston2&address=0x1234567890123456789012345678901234567890"
```

Expected response:
```json
{
  "network": "coston2",
  "address": "0x1234...",
  "fxrpBalance": 12.5,
  "fxrpUsdValue": 26.81,
  "xrpPrice": 2.145,
  "flrPrice": 0.0235,
  "prices": [...]
}
```

### Test 2: Check Frontend Network Requests

1. Open http://localhost:3000/dashboard
2. Open DevTools (F12)
3. Go to Network tab
4. Refresh page
5. Look for request to: `http://localhost:4000/api/portfolio`
6. Click it to see request/response

### Test 3: Verify Auto-Refresh

1. Open Network tab
2. Filter by "Fetch/XHR"
3. Watch for new requests every 30 seconds
4. Each request should return updated data

---

## Debugging Tips

### See What Frontend is Sending

```javascript
// In browser console on frontend page
fetch('http://localhost:4000/api/portfolio?network=coston2&address=0x...')
  .then(r => r.json())
  .then(data => console.log('API Response:', data))
```

### See What Backend is Receiving

```javascript
// In server.js
app.get('/api/portfolio', async (req, res) => {
  console.log('Received request:', {
    network: req.query.network,
    address: req.query.address,
  })
  // ...
})
```

### Check if Backend is Running

```bash
curl http://localhost:4000/api/health
```

### Check if Frontend Can Reach Backend

```javascript
// In browser console
fetch('http://localhost:4000/api/health')
  .then(r => r.json())
  .then(console.log)
```

---

## Summary

The integration works like this:

1. **Frontend** (React) renders a page
2. **useEffect** runs and calls `getPortfolio(address, network)`
3. **API Client** makes HTTP request to backend
4. **Backend** (Express) receives the request
5. **Backend** fetches data from Flare RPC
6. **Backend** returns JSON to frontend
7. **Frontend** updates state with data
8. **Component** re-renders with new data
9. **setInterval** repeats every 30 seconds

This creates a real-time, auto-updating dashboard that pulls live data from the Flare blockchain through the backend API.
