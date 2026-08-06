'use client'

import { useEffect, useState, useCallback } from 'react'
import { DashboardLayout } from '@/components/dashboard-layout'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { AlertCircle, Download, ExternalLink, Info } from 'lucide-react'
import { getHistory } from '@/lib/api'
import { formatHash, formatAddress, formatToken } from '@/lib/format'
import { toCSV, downloadCSV } from '@/lib/csv'
import { HistoryData, MintRecord, RedemptionRecord } from '@/lib/types'
import { useWallet } from '@/lib/wallet-context'

export default function HistoryPage() {
  const { address } = useWallet()

  const [history, setHistory] = useState<HistoryData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    if (!address) return
    setLoading(true)
    try {
      const data = await getHistory(address)
      if (data) setHistory(data)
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
    return () => { mounted = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address])

  if (loading && !history) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <h1 className="text-3xl font-bold">Mint & Redemption History</h1>
          <p className="text-muted-foreground animate-pulse">Scanning on-chain history…</p>
        </div>
      </DashboardLayout>
    )
  }

  const explorerBase = 'https://coston2-explorer.flare.network'

  const exportRedemptionsCSV = () => {
    if (!history || history.redemptions.length === 0) return
    const csv = toCSV<RedemptionRecord>(history.redemptions, [
      'blockNumber',
      'txHash',
      'requestId',
      'agentVault',
      'redeemer',
      'valueUBA',
      'feeUBA',
      'paymentAddress',
    ])
    downloadCSV('redemptions.csv', csv)
  }

  const exportMintsCSV = () => {
    if (!history || history.mints.length === 0) return
    const csv = toCSV<MintRecord>(history.mints, [
      'blockNumber',
      'txHash',
      'agentVault',
      'collateralReservationId',
      'mintedAmountUBA',
      'agentFeeUBA',
      'poolFeeUBA',
    ])
    downloadCSV('mints.csv', csv)
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Mint & Redemption History</h1>
          <p className="text-muted-foreground mt-1">
            Scanned blocks {history?.fromBlock.toLocaleString()} → {history?.toBlock.toLocaleString()} (last{' '}
            {history ? (history.toBlock - history.fromBlock).toLocaleString() : '0'} blocks)
          </p>
        </div>

        {/* Tabs */}
        <div className="space-y-4">
        <Tabs defaultValue="redemptions">
          <TabsList className="bg-muted text-muted-foreground">
            <TabsTrigger value="redemptions">
              Redemptions ({history?.redemptions.length || 0})
            </TabsTrigger>
            <TabsTrigger value="mints">
              Recent Mints ({history?.mints.length || 0})
            </TabsTrigger>
          </TabsList>

          {/* Redemptions Tab */}
          <TabsContent value="redemptions" className="space-y-4">
            {history && history.redemptions.length > 0 ? (
              <Card className="p-6 border-border overflow-x-auto">
                <div className="flex justify-end mb-3">
                  <Button variant="outline" size="sm" onClick={exportRedemptionsCSV}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    Export CSV
                  </Button>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-muted-foreground font-medium">Block #</th>
                      <th className="text-left p-3 text-muted-foreground font-medium">Tx Hash</th>
                      <th className="text-left p-3 text-muted-foreground font-medium">Request ID</th>
                      <th className="text-right p-3 text-muted-foreground font-medium">Value (XRP)</th>
                      <th className="text-right p-3 text-muted-foreground font-medium">Fee (XRP)</th>
                      <th className="text-left p-3 text-muted-foreground font-medium">Payment Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.redemptions.map((redemption, i) => (
                      <tr key={i} className="border-b border-border hover:bg-muted/50">
                        <td className="p-3 font-mono text-xs">{redemption.blockNumber.toLocaleString()}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs">{formatHash(redemption.txHash)}</span>
                            <a
                              href={`${explorerBase}/tx/${redemption.txHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-accent hover:text-accent/80"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </td>
                        <td className="p-3 font-mono">{redemption.requestId}</td>
                        <td className="text-right p-3 font-mono">
                          {formatToken(Number(redemption.valueUBA) / 1e6, 2)}
                        </td>
                        <td className="text-right p-3 font-mono">
                          {formatToken(Number(redemption.feeUBA) / 1e6, 2)}
                        </td>
                        <td className="p-3 font-mono text-xs">{formatAddress(redemption.paymentAddress)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ) : (
              <Card className="p-12 border-border text-center">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground">No redemptions found in this range yet</p>
              </Card>
            )}
          </TabsContent>

          {/* Mints Tab */}
          <TabsContent value="mints" className="space-y-4">
            <Alert className="bg-blue-500/10 border-blue-500/20">
              <Info className="w-4 h-4 text-blue-400" />
              <AlertDescription className="text-blue-200 text-sm">
                Minter address isn&apos;t indexed on-chain, so this shows all recent network mints, not just yours.
              </AlertDescription>
            </Alert>
            {history && history.mints.length > 0 ? (
              <Card className="p-6 border-border overflow-x-auto">
                <div className="flex justify-end mb-3">
                  <Button variant="outline" size="sm" onClick={exportMintsCSV}>
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    Export CSV
                  </Button>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 text-muted-foreground font-medium">Block #</th>
                      <th className="text-left p-3 text-muted-foreground font-medium">Tx Hash</th>
                      <th className="text-left p-3 text-muted-foreground font-medium">Agent Vault</th>
                      <th className="text-right p-3 text-muted-foreground font-medium">Minted (XRP)</th>
                      <th className="text-right p-3 text-muted-foreground font-medium">Agent Fee</th>
                      <th className="text-right p-3 text-muted-foreground font-medium">Pool Fee</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.mints.map((mint, i) => (
                      <tr key={i} className="border-b border-border hover:bg-muted/50">
                        <td className="p-3 font-mono text-xs">{mint.blockNumber.toLocaleString()}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs">{formatHash(mint.txHash)}</span>
                            <a
                              href={`${explorerBase}/tx/${mint.txHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-accent hover:text-accent/80"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </td>
                        <td className="p-3 font-mono text-xs">{formatAddress(mint.agentVault)}</td>
                        <td className="text-right p-3 font-mono">
                          {formatToken(Number(mint.mintedAmountUBA) / 1e6, 2)}
                        </td>
                        <td className="text-right p-3 font-mono">
                          {formatToken(Number(mint.agentFeeUBA) / 1e6, 6)}
                        </td>
                        <td className="text-right p-3 font-mono">
                          {formatToken(Number(mint.poolFeeUBA) / 1e6, 6)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ) : (
              <Card className="p-12 border-border text-center">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground">No recent mints found in this range</p>
              </Card>
            )}
          </TabsContent>
        </Tabs>
        </div>

        {/* Info Panel */}
        <Card className="p-6 border-border bg-muted/30">
          <div className="flex items-start gap-4">
            <Info className="w-5 h-5 text-accent mt-0.5 shrink-0" />
            <div className="text-sm">
              <p className="font-medium mb-2">Data Scanning</p>
              <p className="text-muted-foreground">
                This page scans the last 10,000 blocks for FXRP minting and redemption events. Larger historical scans may take longer to load.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  )
}
