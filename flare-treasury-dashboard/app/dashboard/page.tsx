'use client'

import { useEffect, useState, useCallback } from 'react'
import { DashboardLayout } from '@/components/dashboard-layout'
import { StatCard, SkeletonCard } from '@/components/stat-card'
import { Card } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Legend } from 'recharts'
import { TrendingUp, Wallet, PiggyBank, AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getPortfolio, getPrices } from '@/lib/api'
import { formatUSD, formatToken, formatAddress } from '@/lib/format'
import { PortfolioData, PriceData } from '@/lib/types'
import { useWallet } from '@/lib/wallet-context'

export default function Dashboard() {
  const { address } = useWallet()

  const [portfolio, setPortfolio]   = useState<PortfolioData | null>(null)
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState<string | null>(null)
  // Session price history for sparklines
  const [priceHistory, setPriceHistory] = useState<{ time: string; flr: number; xrp: number }[]>([])

  const fetchData = useCallback(async () => {
    if (!address) return
    setLoading(true)
    setError(null)
    try {
      const [data, prices] = await Promise.all([
        getPortfolio(address),
        getPrices(),
      ])
      if (!data) throw new Error('No data returned from backend.')
      setPortfolio(data)

      // Accumulate session price history (last 20 ticks)
      const flrP = prices.find(p => p.symbol === 'FLR/USD')?.price ?? 0
      const xrpP = prices.find(p => p.symbol === 'XRP/USD')?.price ?? 0
      const label = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      setPriceHistory(prev => {
        const next = [...prev, { time: label, flr: flrP, xrp: xrpP }]
        return next.length > 20 ? next.slice(-20) : next
      })
    } catch (err: any) {
      setError(err?.message ?? 'Failed to load portfolio data. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }, [address])

  useEffect(() => {
    let mounted = true
    const loadData = async () => {
      if (mounted) await fetchData()
    }
    loadData()
    const interval = setInterval(loadData, 30_000)
    return () => {
      mounted = false
      clearInterval(interval)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address])

  if (!portfolio && loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <h1 className="text-3xl font-bold">Portfolio Overview</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const chartData = portfolio ? [
    { name: 'FLR',  value: portfolio.flr.usdValue  ?? 0 },
    { name: 'FXRP', value: portfolio.fxrp.usdValue ?? 0 },
  ] : []

  // A fresh/unfamiliar wallet has a portfolio object but $0 across the
  // board — render an empty state instead of feeding Recharts an
  // all-zero pie, which draws a broken-looking ring rather than a message.
  const hasHoldings = Boolean(portfolio && (portfolio.totalUsd ?? 0) > 0)

  return (
    <DashboardLayout>
      <div className="space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Portfolio Overview</h1>
            {address && (
              <p className="text-xs text-muted-foreground font-mono mt-1">{address}</p>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={fetchData} title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="w-4 h-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Portfolio Value"
            value={portfolio ? formatUSD(portfolio.totalUsd ?? 0) : '—'}
            icon={<TrendingUp className="w-5 h-5" />}
          />
          <StatCard
            label="FLR Balance"
            value={portfolio ? formatToken(portfolio.flr.balance, 2) : '—'}
            subtitle={portfolio ? formatUSD(portfolio.flr.usdValue ?? 0) : '—'}
            icon={<Wallet className="w-5 h-5" />}
          />
          <StatCard
            label="FXRP Balance"
            value={portfolio ? formatToken(portfolio.fxrp.balance, 4) : '—'}
            subtitle={portfolio ? formatUSD(portfolio.fxrp.usdValue ?? 0) : '—'}
            icon={<PiggyBank className="w-5 h-5" />}
          />
          <StatCard
            label="Assets Tracked"
            value="2"
            subtitle="FLR + FXRP"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Allocation */}
          <Card className="p-6 border-border">
            <h2 className="text-lg font-bold mb-4">Asset Allocation</h2>
            {hasHoldings ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%" cy="50%"
                    labelLine={false}
                    label={({ name, value, percent }) =>
                      `${name}: ${formatUSD(Number(value))} (${((percent || 0) * 100).toFixed(0)}%)`
                    }
                    outerRadius={100}
                    dataKey="value"
                  >
                    <Cell fill="#E62058" />
                    <Cell fill="#FF9966" />
                  </Pie>
                  <Tooltip formatter={(v) => formatUSD(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex flex-col items-center justify-center text-center gap-2">
                <Wallet className="w-10 h-10 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground text-sm">
                  {portfolio ? 'No holdings yet on this address' : 'No data'}
                </p>
              </div>
            )}
          </Card>

          {/* Live price sparkline (session data) */}
          <Card className="p-6 border-border">
            <h2 className="text-lg font-bold mb-1">Price Feed (Session)</h2>
            <p className="text-xs text-muted-foreground mb-4">Updates every 30s</p>
            {priceHistory.length > 1 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={priceHistory}>
                  <XAxis dataKey="time" stroke="#666" tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="left"  stroke="#666" width={55} tickFormatter={v => `$${v.toFixed(4)}`} />
                  <YAxis yAxisId="right" orientation="right" stroke="#666" width={55} tickFormatter={v => `$${v.toFixed(2)}`} />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left"  type="monotone" dataKey="flr" stroke="#E62058" dot={false} name="FLR/USD" />
                  <Line yAxisId="right" type="monotone" dataKey="xrp" stroke="#FF9966" dot={false} name="XRP/USD" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                Collecting price data…
              </div>
            )}
          </Card>
        </div>

        {/* Balances Table */}
        <Card className="p-6 border-border">
          <h2 className="text-lg font-bold mb-4">Detailed Balances</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-3 text-muted-foreground font-medium">Asset</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">Token Address</th>
                  <th className="text-right p-3 text-muted-foreground font-medium">Balance</th>
                  <th className="text-right p-3 text-muted-foreground font-medium">USD Value</th>
                </tr>
              </thead>
              <tbody>
                {portfolio && (
                  <>
                    <tr className="border-b border-border hover:bg-muted/50">
                      <td className="p-3 font-medium">{portfolio.flr.symbol}</td>
                      <td className="p-3 font-mono text-xs text-muted-foreground">Native</td>
                      <td className="text-right p-3 font-mono">{formatToken(portfolio.flr.balance)}</td>
                      <td className="text-right p-3">{formatUSD(portfolio.flr.usdValue ?? 0)}</td>
                    </tr>
                    <tr className="border-b border-border hover:bg-muted/50">
                      <td className="p-3 font-medium">{portfolio.fxrp.symbol}</td>
                      <td className="p-3 font-mono text-xs text-muted-foreground">
                        {formatAddress(portfolio.fxrp.tokenAddress || '')}
                      </td>
                      <td className="text-right p-3 font-mono">{formatToken(portfolio.fxrp.balance)}</td>
                      <td className="text-right p-3">{formatUSD(portfolio.fxrp.usdValue ?? 0)}</td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-6 border-2 border-dashed border-accent/30 bg-accent/5">
          <h2 className="text-lg font-bold mb-2 flex items-center gap-2">
            <span className="text-accent">🚀</span> Coming Soon
          </h2>
          <p className="text-muted-foreground">
            Lending & LP position tracking, redemption calculator, and multisig treasury mode.
          </p>
        </Card>
      </div>
    </DashboardLayout>
  )
}
