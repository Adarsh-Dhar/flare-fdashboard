# Quick Start Guide

Get the Flare Treasury Dashboard running in 5 minutes.

---

## ⚡ TL;DR

```bash
# Terminal 1: Start the real backend
cd flare-treasury-backend
npm install
npm run server

# Terminal 2: Start the frontend
cd flare-treasury-dashboard
pnpm install
pnpm dev
```

Then open: **http://localhost:3000**

---

## Prerequisites

- Node.js 18+
- pnpm (or npm/yarn)

---

## Installation

### 1. Set Up the Backend
```bash
cd flare-treasury-backend
npm install
cp .env.example .env
npm run server
```

This starts the real Flare blockchain backend on port 4000.

### 2. Set Up the Frontend
```bash
cd flare-treasury-dashboard
pnpm install
```

The frontend is already configured to connect to `http://localhost:4000/api` via `.env.local`.

### 3. Start Development Server
```bash
pnpm dev
```

This starts the Next.js frontend on port 3000.

### 4. Open in Browser
Navigate to: http://localhost:3000

---

## What You'll See

### Landing Page
- Connect wallet or enter any address
- Select network (Mainnet/Testnet)

### Dashboard (`/dashboard`)
- Real-time FXRP balance
- FLR/USD and XRP/USD prices
- USD portfolio valuation
- Asset allocation pie chart
- Price history chart

### Prices (`/prices`)
- FTSO live price feeds
- FLR/USD, XRP/USD, BTC/USD
- 24h price history
- Raw on-chain values

### Protocol (`/protocol`)
- FAssets protocol parameters
- Collateralization ratios
- Liquidation information
- Mint/redemption fees

### History (`/history`)
- Mint transactions
- Redemption transactions
- Block numbers, hashes, amounts

### Settings (`/settings`)
- Network status
- RPC URL
- Feature roadmap

---

## Verify It's Working

### Check Backend
```bash
curl http://localhost:4000/api/network
curl http://localhost:4000/api/prices
```

Should return live blockchain data with real block numbers and prices.

### Check Frontend
Open DevTools (F12) → Network tab → Go to /dashboard

Should see requests to: `http://localhost:4000/api/wallet/:address`

### Check Auto-Refresh
Watch the Network tab for ~30 seconds

Should see new API calls automatically every 30 seconds

---

## Common Issues

### "Port 3000 in use"
```bash
# Kill the process
kill $(lsof -t -i:3000)

# Or use different port
PORT=3001 pnpm dev:frontend
```

### "Port 4000 in use"
```bash
# Kill the process
kill $(lsof -t -i:4000)

# Or change backend port in flare-treasury-backend/.env
```

### "Cannot connect to API"
1. Check backend is running: `curl http://localhost:4000/api/health`
2. Check frontend env: `NEXT_PUBLIC_API_URL=http://localhost:4000/api`
3. Check browser console for errors (DevTools → Console)

### "RPC Connection Failed"
- Public RPC endpoints may have rate limits
- Try switching network in settings
- Frontend falls back to mock data automatically

---

## What's Integrated

✅ **Frontend connects to Backend**
- All pages fetch real data
- Auto-refresh every 15-30 seconds
- Error fallback to mock data

✅ **Backend connects to Flare**
- FTSO price feeds
- FXRP token balances
- FAssets protocol data

✅ **Multi-Network Support**
- Flare Mainnet
- Coston2 Testnet

---

## Run Separately (Recommended)

### Terminal 1: Backend
```bash
cd flare-treasury-backend
npm run server
```

### Terminal 2: Frontend
```bash
cd flare-treasury-dashboard
pnpm dev
```

---

## Production Deployment

### Frontend (Vercel)
```bash
pnpm build
# Deploy .next folder to Vercel
# Set NEXT_PUBLIC_API_URL env var
```

### Backend (Any Node Host)
```bash
cd flare-treasury-backend
# Deploy to Railway, Render, DigitalOcean, etc.
npm run server
```

---

## Useful Commands

```bash
# Frontend
cd flare-treasury-dashboard
pnpm dev          # Start Next.js dev server
pnpm build        # Build for production
pnpm start        # Run production build
pnpm lint         # Run linter

# Backend
cd flare-treasury-backend
npm run server    # Start Express backend
npm start         # Start backend (same as server)
```

---

## File Structure

```
flare-treasury-dashboard/
├── app/
│   ├── page.tsx             ← Landing page
│   ├── dashboard/           ← Portfolio dashboard
│   ├── prices/              ← Price feeds
│   ├── protocol/            ← Protocol settings
│   ├── history/             ← Transactions
│   └── settings/            ← Network settings
├── components/
│   ├── ui/                  ← UI components
│   ├── sidebar.tsx          ← Navigation
│   └── top-bar.tsx          ← Header
├── lib/
│   ├── api.ts               ← API client
│   ├── types.ts             ← TypeScript types
│   └── format.ts            ← Formatting utilities
├── package.json
└── README.md

flare-treasury-backend/
├── src/
│   ├── server.js            ← Real backend API
│   ├── routes/              ← API routes
│   └── services/            ← Blockchain services
├── .env                     ← Configuration
└── package.json
```

---

## Documentation

- **README.md** - Full project overview
- **INTEGRATION_GUIDE.md** - Technical deep dive
- **API_EXAMPLE.md** - Code examples
- **CHANGES.md** - Complete changelog
- **BACKEND_INTEGRATION_SUMMARY.md** - Integration overview

---

## Test Features

1. **Enter any address**
   - Landing page: Paste Ethereum address
   - Click "View" to see public data

2. **View live blockchain data**
   - Dashboard shows real FLR/FXRP balances
   - Prices page shows live FTSO feeds
   - Protocol page shows real on-chain parameters

3. **Auto-refresh**
   - Wait 30 seconds on dashboard
   - Watch DevTools Network tab
   - New API calls appear automatically with live data

4. **Check transaction history**
   - History page shows real mint/redemption events
   - Data comes from AssetManager contract events

---

## Next Steps

1. ✅ Start backend: `cd flare-treasury-backend && npm run server`
2. ✅ Start frontend: `cd flare-treasury-dashboard && pnpm dev`
3. ✅ Open http://localhost:3000
4. ✅ Enter a wallet address
5. ✅ Watch real blockchain data load in real-time
6. ✅ Read INTEGRATION_GUIDE.md for details

---

## Support

- **Setup issues**: See README.md
- **API questions**: See INTEGRATION_GUIDE.md
- **Code examples**: See API_EXAMPLE.md
- **All changes**: See CHANGES.md

---

**That's it!** 🎉

Your Flare Treasury Dashboard is now running with full backend integration.
