'use client'

import { useEffect, useState, useRef } from 'react'
import { DashboardLayout } from '@/components/dashboard-layout'
import { StatCard, SkeletonCard } from '@/components/stat-card'
import { Card } from '@/components/ui/card'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, Info } from 'lucide-react'
import { getPrices } from '@/lib/api'
import { formatUSD, formatToken } from '@/lib/format'
import { PriceData } from '@/lib/types'

export default function PricesPage() {
  const [prices, setPrices] = useState<PriceData[]>([])
  const [priceHistory, setPriceHistory] = useState<Map<string, number[]>>(new Map())
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(() => Date.now())
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const data = await getPrices()
        setPrices(data)

        // Add to history
        setPriceHistory((prev) => {
          const newHistory = new Map(prev)
          data.forEach((price) => {
            const history = newHistory.get(price.symbol) || []
            history.push(price.price)
            if (history.length > 20) history.shift()
            newHistory.set(price.symbol, history)
          })
          return newHistory
        })
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 15000)
    intervalRef.current = setInterval(() => setNow(Date.now()), 1000)
    return () => {
      clearInterval(interval)
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  if (loading && prices.length === 0) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <h1 className="text-3xl font-bold">FTSO Live Price Feeds</h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">FTSO Live Price Feeds</h1>
          <p className="text-muted-foreground mt-1">
            Powered by Flare&apos;s native decentralized oracle (FTSOv2)
          </p>
        </div>

        {/* Price Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {prices.map((price) => (
            <Card key={price.symbol} className="p-6 border-border hover:border-accent/50 transition-colors">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-sm text-muted-foreground">{price.symbol}</p>
                  <p className="text-2xl font-bold text-foreground mt-1">{formatUSD(price.price)}</p>
                </div>
                <TrendingUp className="w-5 h-5 text-accent" />
              </div>
              <p className="text-xs text-muted-foreground">
                Updated {Math.round((now - price.timestamp * 1000) / 1000)}s ago
              </p>
            </Card>
          ))}
        </div>

        {/* Full Data Table */}
        <Card className="p-6 border-border">
          <h2 className="text-lg font-bold mb-4">Full Price Data</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left p-3 text-muted-foreground font-medium">Symbol</th>
                  <th className="text-right p-3 text-muted-foreground font-medium">Price (USD)</th>
                  <th className="text-right p-3 text-muted-foreground font-medium">Decimals</th>
                  <th className="text-right p-3 text-muted-foreground font-medium">Raw On-chain Value</th>
                  <th className="text-right p-3 text-muted-foreground font-medium">Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {prices.map((price) => (
                  <tr key={price.symbol} className="border-b border-border hover:bg-muted/50 group">
                    <td className="p-3 font-medium group-hover:text-accent transition-colors">
                      {price.symbol}
                    </td>
                    <td className="text-right p-3 font-mono">{formatUSD(price.price)}</td>
                    <td className="text-right p-3 font-mono text-muted-foreground">{price.decimals}</td>
                    <td className="text-right p-3 font-mono text-muted-foreground text-xs">
                      {price.rawValue}
                    </td>
                    <td className="text-right p-3 text-muted-foreground text-xs">
                      {new Date(price.timestampISO).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Sparkline Section */}
        <Card className="p-6 border-border">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Price Trends (Session)</h2>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Info className="w-4 h-4" />
              Session data only, resets on reload
            </div>
          </div>
          <div className="space-y-4">
            {Array.from(priceHistory.entries()).map(([symbol, history]) => (
              <div key={symbol}>
                <p className="text-sm font-medium mb-2">{symbol}</p>
                {history.length > 1 ? (
                  <ResponsiveContainer width="100%" height={60}>
                    <LineChart
                      data={history.map((price, i) => ({
                        index: i,
                        price,
                      }))}
                      margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                    >
                      <Line
                        type="monotone"
                        dataKey="price"
                        stroke="#E62058"
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-xs text-muted-foreground">Waiting for data...</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  )
}
