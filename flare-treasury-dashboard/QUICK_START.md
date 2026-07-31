# Quick Start Guide

Get the Flare Treasury Dashboard running in 2 minutes.

---

## ⚡ TL;DR

```bash
cd /vercel/share/v0-project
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

### 1. Install Dependencies
```bash
pnpm install
```

This installs:
- Next.js, React, TypeScript
- Express (backend)
- Recharts (charts)
- ethers.js (Web3)
- Everything else needed

### 2. Start Development Server
```bash
pnpm dev
```

This runs TWO servers concurrently:
- **Backend**: http://localhost:4000
- **Frontend**: http://localhost:3000

### 3. Open in Browser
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
curl http://localhost:4000/api/health
```

Should return: `{"status":"ok",...}`

### Check Frontend
Open DevTools (F12) → Network tab → Go to /dashboard

Should see requests to: `http://localhost:4000/api/portfolio`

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

# Or use different port
PORT=5000 node server.js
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

## Run Separately (If Needed)

### Terminal 1: Backend
```bash
pnpm dev:backend
```

### Terminal 2: Frontend
```bash
pnpm dev:frontend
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
# Deploy to Railway, Render, DigitalOcean, etc.
node server.js
```

---

## Useful Commands

```bash
# Start both servers
pnpm dev

# Start only backend
pnpm dev:backend

# Start only frontend
pnpm dev:frontend

# Build for production
pnpm build

# Run production build
pnpm start

# Check for TypeScript errors
pnpm exec tsc --noEmit

# Run linter
pnpm lint
```

---

## File Structure

```
├── server.js                 ← Backend API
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

2. **Switch networks**
   - Settings page or landing page
   - Select Mainnet or Coston2
   - All pages update automatically

3. **Auto-refresh**
   - Wait 30 seconds on dashboard
   - Watch DevTools Network tab
   - New API calls appear automatically

4. **Error handling**
   - Turn off backend: `kill $(lsof -t -i:4000)`
   - Dashboard still works with mock data
   - Restart backend to see real data again

---

## Next Steps

1. ✅ Run `pnpm dev`
2. ✅ Open http://localhost:3000
3. ✅ Enter a wallet address
4. ✅ Watch data load in real-time
5. ✅ Read INTEGRATION_GUIDE.md for details

---

## Support

- **Setup issues**: See README.md
- **API questions**: See INTEGRATION_GUIDE.md
- **Code examples**: See API_EXAMPLE.md
- **All changes**: See CHANGES.md

---

**That's it!** 🎉

Your Flare Treasury Dashboard is now running with full backend integration.
