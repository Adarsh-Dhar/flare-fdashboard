# Flare Treasury Dashboard

A full-stack web application for monitoring FXRP balances, FTSO price feeds, FAssets protocol parameters, and mint/redemption history on the Flare network.

## Stack

- **Frontend**: Next.js 16 + React 19 + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + ethers.js
- **Charts**: Recharts
- **Network**: Flare Mainnet & Coston2 Testnet

## Features

- 📊 **Portfolio Dashboard** - Real-time FXRP and FLR balances with USD valuation
- 💹 **FTSO Price Feeds** - Live on-chain prices for FLR/USD, XRP/USD, BTC/USD
- ⚙️ **Protocol Settings** - FAssets parameters like lot size, fees, and collateralization ratios
- 📜 **History Tracking** - Mint and redemption events from the blockchain
- 🌍 **Multi-Network** - Switch between Flare Mainnet and Coston2 Testnet
- 🔐 **Read-Only Mode** - View any public address without wallet connection

## Quick Start

### Prerequisites

- Node.js 18+
- pnpm (or npm/yarn)

### Installation

1. **Clone and install**:
```bash
pnpm install
```

2. **Set up environment** (optional):
```bash
cp .env.example .env.local
```

3. **Run development server**:
```bash
# Runs both backend (port 4000) and frontend (port 3000) concurrently
pnpm dev

# Or run separately:
pnpm dev:backend    # Terminal 1 - Backend on port 4000
pnpm dev:frontend   # Terminal 2 - Frontend on port 3000
```

4. **Open in browser**:
```
http://localhost:3000
```

## Architecture

### Frontend (`/app` + `/components`)

- **Landing Page** - Connect wallet or enter any address
- **Dashboard** - Portfolio overview with asset breakdown
- **Prices** - Live FTSO price feeds with 24h history
- **Protocol** - FAssets protocol settings and liquidation parameters
- **History** - Mint and redemption transaction history
- **Settings** - Network info and feature roadmap

### Backend (`server.js`)

REST API endpoints:

- `GET /api/health` - Health check
- `GET /api/ftso-prices` - Fetch FTSO price feeds
- `GET /api/fxrp-balance` - Get FXRP token balance for an address
- `GET /api/portfolio` - Combined portfolio data (balance + prices)
- `GET /api/protocol-data` - FAssets protocol parameters
- `GET /api/history` - Mint/redemption events

**Query Parameters**:
- `network` - `mainnet` or `coston2` (default: `coston2`)
- `address` - Ethereum address for balance queries
- `feeds` - Comma-separated feed symbols (e.g., `FLR/USD,XRP/USD,BTC/USD`)
- `type` - `all`, `mints`, or `redemptions` for history

**Example Requests**:

```bash
# Get prices
curl "http://localhost:4000/api/ftso-prices?network=coston2&feeds=FLR/USD,XRP/USD,BTC/USD"

# Get FXRP balance
curl "http://localhost:4000/api/fxrp-balance?network=coston2&address=0x..."

# Get portfolio
curl "http://localhost:4000/api/portfolio?network=coston2&address=0x..."

# Get protocol data
curl "http://localhost:4000/api/protocol-data?network=coston2"

# Get history
curl "http://localhost:4000/api/history?network=coston2&type=redemptions"
```

## Environment Variables

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api    # Frontend API URL
PORT=4000                                         # Backend server port
```

## Deployment

### Frontend (Vercel)

```bash
pnpm build
# Deploy the `.next` folder to Vercel
```

### Backend (Node.js Server)

Deploy `server.js` to any Node.js hosting:

```bash
node server.js
```

Update `NEXT_PUBLIC_API_URL` environment variable to point to your backend URL.

## API Improvements for Production

The current backend API provides mock data for history and protocol settings. To use real on-chain data:

1. **Connect to Flare RPC** - Replace mock data with actual smart contract calls
2. **Add CORS** - Already configured, but may need adjustment for production domains
3. **Add Rate Limiting** - Prevent abuse of price feed endpoints
4. **Cache Responses** - Use Redis or similar for frequently accessed data
5. **Add Authentication** - Optional: Add API key validation

## Project Structure

```
├── app/
│   ├── page.tsx              # Landing page
│   ├── dashboard/
│   │   └── page.tsx          # Portfolio dashboard
│   ├── prices/
│   │   └── page.tsx          # FTSO prices
│   ├── protocol/
│   │   └── page.tsx          # Protocol settings
│   ├── history/
│   │   └── page.tsx          # Mint/redemption history
│   ├── settings/
│   │   └── page.tsx          # Network settings
│   ├── layout.tsx            # Root layout
│   └── globals.css           # Global styles
├── components/
│   ├── ui/                   # Reusable UI components
│   ├── sidebar.tsx           # Navigation sidebar
│   ├── top-bar.tsx           # Header with address display
│   └── ...
├── lib/
│   ├── api.ts                # API client functions
│   ├── types.ts              # TypeScript interfaces
│   ├── format.ts             # Formatting utilities
│   └── utils.ts              # Helper functions
├── server.js                 # Express backend server
├── package.json
└── tsconfig.json
```

## Features & Roadmap

### Implemented ✅
- FXRP & FLR balance tracking
- Live FTSO price feeds
- FAssets protocol parameters
- Mint/redemption history (mock data)
- Multi-network support
- Read-only address viewing
- Real-time price history (session-based)

### Coming Soon 🚀
- Lending/LP position tracking
- Redemption cost calculator
- Multisig/DAO treasury mode
- Historical price/yield charts (persisted)
- Wallet connection via MetaMask

## Security Considerations

- **Read-Only Mode** - No private keys are handled
- **CORS Enabled** - API accepts requests from frontend origin
- **No Auth** - Currently designed for public data viewing
- **HTTPS Recommended** - Use HTTPS in production

## Troubleshooting

**API Connection Failed**:
- Ensure backend is running: `pnpm dev:backend`
- Check `NEXT_PUBLIC_API_URL` in `.env.local`
- Verify ports aren't blocked: 3000 (frontend), 4000 (backend)

**RPC Connection Failed**:
- Check Flare RPC endpoints:
  - Mainnet: `https://flare-api.flare.network/ext/C/rpc`
  - Coston2: `https://coston2-api.flare.network/ext/C/rpc`
- May encounter rate limits on public endpoints

**Data Not Updating**:
- Check browser console for errors
- Verify network is correctly selected
- Try refreshing or changing address

## License

Built for Flare Summer Signal 2026 Hackathon

## Resources

- [Flare Developer Docs](https://dev.flare.network)
- [FTSO Guide](https://dev.flare.network/ftso/getting-started)
- [FAssets](https://dev.flare.network/fassets)
- [ethers.js Docs](https://docs.ethers.org)
