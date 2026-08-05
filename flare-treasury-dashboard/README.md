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

1. **Set up the backend**:
```bash
cd flare-treasury-backend
npm install
cp .env.example .env
npm run server
```

2. **Set up the frontend**:
```bash
cd flare-treasury-dashboard
pnpm install
cp .env.example .env.local
```

3. **Run development server**:
```bash
pnnpm dev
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

### Backend (`flare-treasury-backend/`)

The real backend is located in the `flare-treasury-backend/` directory with these REST API endpoints:

- `GET /api/network` - Network information and current block
- `GET /api/prices` - Live FTSO price feeds
- `GET /api/wallet/:address` - Wallet balances (FLR + FXRP)
- `GET /api/fassets/settings` - FAssets protocol parameters
- `GET /api/history/:address` - Mint and redemption events
- `GET /api/summary/:address` - All-in-one wallet data

**Query Parameters**:
- `network` - `mainnet` or `coston2` (default: `coston2`)
- `address` - Ethereum address for balance queries
- `feeds` - Comma-separated feed symbols (e.g., `FLR/USD,XRP/USD,BTC/USD`)
- `type` - `all`, `mints`, or `redemptions` for history

**Example Requests**:

```bash
# Get network info
curl http://localhost:4000/api/network

# Get prices
curl http://localhost:4000/api/prices

# Get wallet data
curl http://localhost:4000/api/wallet/0xYourAddress

# Get protocol settings
curl http://localhost:4000/api/fassets/settings

# Get history
curl "http://localhost:4000/api/history/0xYourAddress?lookback=10000"
```

## Environment Variables

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api    # Points to real backend
```

### Backend (.env)
```env
NETWORK=coston2                                   # Network: mainnet or coston2
PORT=4000                                         # Backend server port
WATCH_ADDRESS=0x...                               # Default wallet to monitor
```

## Deployment

### Frontend (Vercel)

```bash
pnpm build
# Deploy the `.next` folder to Vercel
```

### Backend (Node.js Server)

Deploy the real backend from `flare-treasury-backend/`:

```bash
cd flare-treasury-backend
npm run server
```

Update `NEXT_PUBLIC_API_URL` environment variable to point to your deployed backend URL.

## Data Sources

The backend uses real on-chain data from Flare:

- **FTSO Price Feeds** - Live prices from FtsoV2 contract
- **Wallet Balances** - Real FLR and FXRP balances from blockchain
- **Protocol Settings** - Actual FAssets parameters from AssetManager contract
- **Transaction History** - Real mint/redemption events from blockchain logs

No mock data is used in the current implementation.

## Project Structure

```
flare-treasury-dashboard/           # Frontend (Next.js)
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
│   └── wallet-context.tsx    # Wallet state context
├── package.json
└── tsconfig.json

flare-treasury-backend/              # Backend (Express)
├── src/
│   ├── server.js            # Express server entry point
│   ├── routes/              # API route handlers
│   │   ├── network.js       # Network info
│   │   ├── prices.js        # FTSO price feeds
│   │   ├── wallet.js        # Wallet balances
│   │   ├── fassets.js       # FAssets protocol data
│   │   ├── history.js       # Transaction history
│   │   └── summary.js       # Combined wallet data
│   ├── services/            # Blockchain services
│   │   ├── registry.js      # Contract registry
│   │   ├── ftso.js          # FTSO price feeds
│   │   ├── fassets.js       # FAssets contracts
│   │   └── history.js       # Event log fetching
│   ├── config/              # Configuration
│   │   └── index.js         # Network settings
│   └── abis/                # Smart contract ABIs
├── .env                     # Backend configuration
└── package.json
```

## Features & Roadmap

### Implemented ✅
- FXRP & FLR balance tracking (real blockchain data)
- Live FTSO price feeds (on-chain data)
- FAssets protocol parameters (smart contract data)
- Mint/redemption history (blockchain events)
- Multi-network support (mainnet + coston2)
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
- Ensure backend is running: `cd flare-treasury-backend && npm run server`
- Check `NEXT_PUBLIC_API_URL` in `.env.local` (should be `http://localhost:4000/api`)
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
