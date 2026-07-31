# Frontend-Backend Integration Guide

## Overview

The Flare Treasury Dashboard has been successfully integrated with a custom Express backend API. This guide explains how the frontend connects to the backend and how to verify the integration.

## Architecture

### Backend (`server.js`)

An Express server that provides REST API endpoints for:
- **FTSO Price Feeds** - Live on-chain cryptocurrency prices
- **FXRP Balance** - Token balance queries for Ethereum addresses
- **Portfolio** - Combined balance + price data
- **Protocol Settings** - FAssets protocol parameters
- **History** - Mint and redemption transaction events

**Runs on**: `http://localhost:4000`

### Frontend (`Next.js + React`)

Pages that consume backend API:
- `/dashboard` - Portfolio dashboard with charts
- `/prices` - FTSO price feed display
- `/protocol` - Protocol settings overview
- `/history` - Transaction history
- `/settings` - Network configuration

**Runs on**: `http://localhost:3000`

## Running the Full Stack

### Option 1: Run Everything Together (Recommended)

```bash
cd /vercel/share/v0-project
pnpm dev
```

This starts BOTH servers concurrently:
- Backend API: http://localhost:4000
- Frontend Web App: http://localhost:3000

### Option 2: Run Separately (For Debugging)

Terminal 1 - Backend:
```bash
cd /vercel/share/v0-project
pnpm dev:backend
```

Terminal 2 - Frontend:
```bash
cd /vercel/share/v0-project
pnpm dev:frontend
```

## API Endpoints

### Health Check
```
GET /api/health
Response: { status: "ok", timestamp: "2026-07-31T..." }
```

### FTSO Price Feeds
```
GET /api/ftso-prices?network=coston2&feeds=FLR/USD,XRP/USD,BTC/USD

Response:
{
  "network": "coston2",
  "prices": [
    {
      "symbol": "FLR/USD",
      "price": 0.0235,
      "decimals": 5,
      "rawValue": "2350",
      "timestamp": 1785000000,
      "timestampISO": "2026-07-31T..."
    },
    ...
  ]
}
```

### FXRP Balance
```
GET /api/fxrp-balance?network=coston2&address=0x...

Response:
{
  "network": "coston2",
  "address": "0x...",
  "tokenAddress": "0x...",
  "symbol": "FXRP",
  "balance": 12.5,
  "balanceRaw": "12500000000000000000",
  "decimals": 18
}
```

### Portfolio (All Data Combined)
```
GET /api/portfolio?network=coston2&address=0x...

Response:
{
  "network": "coston2",
  "address": "0x...",
  "fxrpBalance": 12.5,
  "fxrpUsdValue": 26.81,
  "xrpPrice": 2.145,
  "flrPrice": 0.0235,
  "prices": [...]
}
```

### Protocol Settings
```
GET /api/protocol-data?network=coston2

Response:
{
  "network": "coston2",
  "lotSize": 20000,
  "mintingFee": 0.5,
  "redemptionFee": 0.5,
  "collateralizationBandwidthHours": 12,
  "availableAgents": 8,
  "totalCollateral": 185234500,
  "minCollateralRatio": 1.6,
  "ccbTime": 12
}
```

### Transaction History
```
GET /api/history?network=coston2&type=all|redemptions|mints

Response:
{
  "network": "coston2",
  "redemptions": [
    {
      "hash": "0x...",
      "blockNumber": 5234567,
      "timestamp": 1690000000,
      "type": "REDEMPTION",
      "amount": 50000,
      "status": "completed"
    },
    ...
  ],
  "mints": [...]
}
```

## Frontend API Calls

The frontend makes API calls through `/lib/api.ts`:

### Key Functions

```typescript
// Get FTSO prices
const prices = await getPrices(network)

// Get FXRP balance for an address
const balance = await getFxrpBalance(address, network)

// Get complete portfolio data
const portfolio = await getPortfolio(address, network)

// Get protocol settings
const settings = await getProtocolSettings(network)

// Get mint/redemption history
const history = await getHistory(address, network, type)

// Get network info
const networkInfo = await getNetwork(network)
```

## Data Flow Example: Dashboard Page

1. **User lands on `/dashboard`**
   - Reads wallet address from localStorage
   - Reads network from localStorage

2. **Component mounts (useEffect)**
   - Calls `getPortfolio(address, network)`
   - Frontend makes request to: `GET http://localhost:4000/api/portfolio?network=coston2&address=0x...`

3. **Backend processes request**
   - Validates address format
   - Connects to Flare RPC endpoint
   - Queries smart contracts for:
     - FXRP balance
     - FTSO prices (FLR/USD, XRP/USD)
   - Calculates USD valuation
   - Returns JSON response

4. **Frontend receives data**
   - Updates state with portfolio data
   - Renders charts and stat cards
   - Sets up 30-second auto-refresh interval

5. **Auto-refresh**
   - Every 30 seconds, calls `getPortfolio()` again
   - Updates charts and numbers in real-time

## Environment Variables

### Frontend (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

This tells the frontend where the backend API is running.

### Backend (server.js)

```env
PORT=4000
```

The backend server port (can be changed, but update frontend env var too).

## Production Deployment

### Frontend (Vercel)

1. Deploy to Vercel normally
2. Set environment variable: `NEXT_PUBLIC_API_URL=https://your-backend-url/api`
3. Redeploy

### Backend (Node.js Hosting)

1. Deploy `server.js` to your Node.js host (Railway, Render, DigitalOcean, AWS, etc.)
2. Set `PORT` environment variable
3. Ensure CORS allows your frontend domain
4. Backend will be available at: `https://your-backend-url`

## Troubleshooting

### "API connection failed" error in frontend

**Symptom**: Dashboard shows error message

**Solutions**:
1. Check backend is running: `curl http://localhost:4000/api/health`
2. Verify `NEXT_PUBLIC_API_URL` in frontend code matches backend URL
3. Check browser console for CORS errors
4. Ensure both servers are on expected ports (3000 for frontend, 4000 for backend)

### "Cannot connect to Flare RPC"

**Symptom**: Backend API returns error when querying prices/balance

**Solutions**:
1. Check Flare RPC endpoint is available:
   - Mainnet: `https://flare-api.flare.network/ext/C/rpc`
   - Coston2: `https://coston2-api.flare.network/ext/C/rpc`
2. You may hit rate limits on public endpoints
3. Consider using a paid RPC provider (Infura, Alchemy, etc.)

### "Invalid address" when querying balance

**Symptom**: Returns `{error: "Invalid address"}`

**Solutions**:
1. Ensure address starts with `0x`
2. Ensure address is 42 characters total
3. Use checksummed address (proper capitalization)
4. Use valid Ethereum address format

### Frontend not auto-refreshing data

**Symptom**: Data stops updating after initial load

**Solutions**:
1. Check browser console for errors
2. Verify network request in DevTools Network tab
3. Check if interval is being cleared correctly
4. Restart dev server

## API Response Caching

The frontend caches responses in several ways:

1. **Next.js Automatic Caching** - API calls are revalidated every 15 seconds
2. **React State** - Data persists in component state until new fetch
3. **setInterval** - Auto-refresh every 15-30 seconds depending on page

This balances freshness with performance.

## Adding New API Endpoints

To add a new endpoint:

1. **Add Express route to `server.js`**:
```javascript
app.get('/api/my-endpoint', async (req, res) => {
  try {
    const result = await fetchData()
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})
```

2. **Add API client function to `/lib/api.ts`**:
```typescript
export async function getMyData(): Promise<MyType> {
  try {
    return await fetchAPI('/my-endpoint')
  } catch {
    return mockMyData()
  }
}
```

3. **Use in component**:
```typescript
const data = await getMyData()
```

## Testing the Integration

### Test 1: Backend is running
```bash
curl http://localhost:4000/api/health
```

Expected: `{"status":"ok","timestamp":"2026-07-31T..."}`

### Test 2: Frontend can reach backend
```bash
# In browser console on http://localhost:3000
fetch('http://localhost:4000/api/health').then(r => r.json()).then(console.log)
```

Expected: Health check response logged to console

### Test 3: Dashboard loads data
1. Navigate to http://localhost:3000/dashboard
2. Open DevTools Network tab
3. Should see requests to `/api/portfolio` returning data
4. Charts should render with values

### Test 4: Data auto-refreshes
1. Open DevTools Network tab
2. Watch for requests to `/api/portfolio` every 30 seconds
3. Values in charts should update

## Performance Optimization

### Current Approach

- **Data Revalidation**: 15-30 second intervals (configurable)
- **Caching**: Next.js built-in caching + React state
- **Auto-refresh**: setInterval on each page
- **Error Fallback**: Mock data when API fails

### Future Improvements

1. **Redis Caching** - Cache API responses server-side
2. **WebSocket Updates** - Real-time price updates instead of polling
3. **Graph QL** - More efficient data fetching
4. **Database** - Persist historical data
5. **CDN** - Cache static assets and API responses globally

## Summary

✅ **What's Connected**:
- Frontend pages make HTTP requests to backend API
- Backend connects to Flare RPC nodes
- Data flows: RPC → Backend → Frontend → Charts

✅ **How to Verify**:
- Both servers running on correct ports
- API health check responding
- Frontend receiving data
- Charts rendering with values

✅ **Ready for**:
- Local development and testing
- Production deployment
- Adding more endpoints and features
- Scaling with caching and optimization
