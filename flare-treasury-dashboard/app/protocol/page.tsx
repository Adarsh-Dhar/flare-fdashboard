'use client'

import { useEffect, useState } from 'react'
import { DashboardLayout } from '@/components/dashboard-layout'
import { StatCard, SkeletonCard } from '@/components/stat-card'
import { Card } from '@/components/ui/card'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { HelpCircle, Server } from 'lucide-react'
import { getProtocolSettings } from '@/lib/api'
import { formatPercent, formatBIPS, formatSecondsToHuman, formatUSD } from '@/lib/format'
import { ProtocolSettings } from '@/lib/types'
import { RedemptionCalculator } from '@/components/redemption-calculator'

export default function ProtocolPage() {
  const [settings, setSettings] = useState<ProtocolSettings | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const data = await getProtocolSettings()
        if (data) setSettings(data)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading && !settings) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <h1 className="text-3xl font-bold">FAssets Protocol Parameters</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (!settings) {
    return (
      <DashboardLayout>
        <Alert variant="destructive">
          <AlertDescription>Failed to load protocol settings</AlertDescription>
        </Alert>
      </DashboardLayout>
    )
  }

  const liquidationData = settings.liquidationStepsBIPS.map((bips, i) => ({
    step: `Step ${i + 1}`,
    percentage: formatBIPS(bips),
  }))

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">FAssets Protocol Parameters</h1>
          <p className="text-muted-foreground mt-1">
            Live settings read directly from the AssetManager smart contract
          </p>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard
            label="Lot Size (XRP)"
            value={`${settings.lotSizeXrp} XRP`}
            icon={<Server className="w-5 h-5" />}
          />
          <StatCard
            label="Minimum Redeemable"
            value={`${settings.minimumRedeemXrp} XRP`}
          />
          <StatCard
            label="Redemption Fee"
            value={formatPercent(settings.redemptionFeePct)}
            subtitle={`(${settings.redemptionFeeBIPS} BIPS)`}
          />
          <StatCard
            label="Collateral Reservation Fee"
            value={formatPercent(settings.collateralReservationFeePct)}
            subtitle={`(${settings.collateralReservationFeeBIPS} BIPS)`}
          />
          <StatCard
            label="Reservation Fee / 1 Lot"
            value={`${settings.reservationFeeFor1LotFlr.toFixed(4)} FLR`}
          />
          <StatCard
            label="Minting Cap"
            value={settings.mintingCapXrp ? `${settings.mintingCapXrp} XRP` : 'Unlimited'}
            subtitle={settings.mintingCapXrp ? '' : 'No cap enforced'}
          />
          <StatCard
            label="CCB Time"
            value={formatSecondsToHuman(settings.ccbTimeSeconds)}
          />
          <StatCard
            label="Available Agents"
            value={settings.availableAgentCount.toString()}
            subtitle="Liquidity signal ↑"
          />
        </div>

        {/* Liquidation Ladder */}
        <Card className="p-6 border-border">
          <h2 className="text-lg font-bold mb-4">Liquidation Collateral Factors</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Thresholds an agent must maintain before facing liquidation. Higher percentages indicate stricter collateral requirements.
          </p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={liquidationData}>
              <XAxis dataKey="step" stroke="#666" />
              <YAxis stroke="#666" label={{ value: 'Collateral %', angle: -90, position: 'insideLeft' }} />
              <Tooltip formatter={(value: unknown) => `${Number(value).toFixed(2)}%`} />
              <Bar dataKey="percentage" fill="#E62058">
                {liquidationData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={`rgba(230, 32, 88, ${0.6 + index * 0.2})`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-6 p-4 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground font-mono">
              Thresholds: {settings.liquidationStepsBIPS.map((b) => `${formatBIPS(b).toFixed(1)}%`).join(' → ')}
            </p>
          </div>
        </Card>

        {/* Info Panel */}
        <Card className="p-6 border-border">
          <div className="flex items-center gap-2 mb-4">
            <HelpCircle className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-bold">What Do These Mean?</h2>
          </div>
          <div className="space-y-2">
          <Accordion type="single" collapsible>
            <AccordionItem value="lot-size">
              <AccordionTrigger className="text-sm font-medium hover:text-accent">
                Lot Size
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                The minimum amount of XRP that must be minted in a single transaction. Smaller lot sizes increase flexibility but may increase transaction frequency.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="redemption-fee">
              <AccordionTrigger className="text-sm font-medium hover:text-accent">
                Redemption Fee
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                The percentage fee charged when redeeming FXRP back to XRP. This incentivizes long-term holding and helps maintain protocol stability.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="ccb-time">
              <AccordionTrigger className="text-sm font-medium hover:text-accent">
                CCB Time (Collateral Call Buffer)
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                The grace period before an agent with insufficient collateral is automatically liquidated. This gives agents time to add collateral.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="minting-cap">
              <AccordionTrigger className="text-sm font-medium hover:text-accent">
                Minting Cap
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                The maximum amount of FXRP that can be minted. If set, this limits the total supply. Unlimited means no hard cap is enforced.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="agents">
              <AccordionTrigger className="text-sm font-medium hover:text-accent">
                Available Agents
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                Active agents ready to mint/redeem FXRP. More agents increase liquidity and reduce counterparty risk. Fewer agents may increase spreads.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          </div>
        </Card>

        {/* Redemption Calculator */}
        <RedemptionCalculator />

        {/* Raw Data Card */}
        <Card className="p-6 border-border">
          <h2 className="text-lg font-bold mb-4">Raw Contract Values</h2>
          <div className="bg-muted p-4 rounded font-mono text-xs text-muted-foreground overflow-auto max-h-64">
            <pre>{JSON.stringify(settings, null, 2)}</pre>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  )
}
