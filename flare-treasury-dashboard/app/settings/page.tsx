'use client'

import { useEffect, useState } from 'react'
import { DashboardLayout } from '@/components/dashboard-layout'
import { Card } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Copy, CheckCircle2, Clock, ExternalLink, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getNetwork } from '@/lib/api'
import { NetworkInfo } from '@/lib/types'

const FEATURES = [
  'FXRP & FLR balance tracking',
  'Live FTSO price feeds',
  'FAssets protocol parameters',
  'Mint/redemption history',
  'Redemption cost calculator',
  'CSV export for mint/redemption history',
]

const COMING_SOON = [
  'Lending/LP position tracking',
  'Multisig/DAO treasury mode',
  'Price/yield history charts beyond session data',
]

export default function SettingsPage() {
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const data = await getNetwork()
        if (data) setNetworkInfo(data)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 15000)
    return () => clearInterval(interval)
  }, [])

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <h1 className="text-3xl font-bold">Settings & Network</h1>

        {/* Network Status Card */}
        <Card className="p-6 border-border">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold">Network Status</h2>
              <p className="text-sm text-muted-foreground">Current connection information</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs font-medium text-green-500">Connected</span>
            </div>
          </div>

          {networkInfo ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Network Name</label>
                <p className="text-foreground font-mono mt-1">{networkInfo.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Chain ID</label>
                  <p className="text-foreground font-mono mt-1">{networkInfo.chainId}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Current Block</label>
                  <p className="text-foreground font-mono mt-1">{networkInfo.blockNumber.toLocaleString()}</p>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-muted-foreground">RPC URL</label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(networkInfo.rpcUrl)}
                    className="text-xs h-6"
                  >
                    {copied ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 mr-1" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <div className="bg-muted p-3 rounded text-xs font-mono text-muted-foreground break-all">
                  {networkInfo.rpcUrl}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground">Loading network info...</p>
          )}
        </Card>

        {/* Features List */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Live Features */}
          <Card className="p-6 border-border">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-green-500" />
              Live Features
            </h2>
            <ul className="space-y-3">
              {FEATURES.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-green-500 mt-1 flex-shrink-0" />
                  <span className="text-sm text-foreground">{feature}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* Coming Soon */}
          <Card className="p-6 border-border">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              Coming Soon
            </h2>
            <ul className="space-y-3">
              {COMING_SOON.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-muted-foreground mt-1 flex-shrink-0" />
                  <span className="text-sm text-muted-foreground">{feature}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* About Section */}
        <Card className="p-6 border-border">
          <h2 className="text-lg font-bold mb-4">About</h2>
          <p className="text-sm text-muted-foreground mb-6">
            <strong>Flare Treasury Dashboard</strong> is a hackathon submission for{' '}
            <strong>Flare Summer Signal 2026</strong>. This application provides read-only portfolio
            analytics and real-time data from Flare&apos;s decentralized oracle network (FTSOv2) and FAssets
            protocol. All data is fetched on-chain and displayed in real-time.
          </p>

          <div className="flex flex-col sm:flex-row gap-4">
            <a
              href="https://flare-explorer.flare.network"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button className="w-full sm:w-auto bg-accent text-accent-foreground hover:bg-accent/90">
                <ExternalLink className="w-4 h-4 mr-2" />
                Flare Explorer
              </Button>
            </a>
            <a
              href="https://dev.flare.network"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" className="w-full sm:w-auto border-border">
                <ExternalLink className="w-4 h-4 mr-2" />
                Developer Docs
              </Button>
            </a>
          </div>
        </Card>

        {/* Security Note */}
        <Alert className="bg-blue-500/10 border-blue-500/20">
          <Zap className="w-4 h-4 text-blue-400" />
          <AlertDescription className="text-blue-200 text-sm">
            This application is <strong>read-only</strong>. No transactions are signed or submitted. All data is publicly
            available and fetched directly from on-chain sources.
          </AlertDescription>
        </Alert>

        {/* Footer */}
        <div className="text-center p-6 text-xs text-muted-foreground">
          <p>Flare Treasury Dashboard v1.0</p>
          <p className="mt-2">Built with Next.js, TypeScript, Tailwind CSS, and shadcn/ui</p>
        </div>
      </div>
    </DashboardLayout>
  )
}
