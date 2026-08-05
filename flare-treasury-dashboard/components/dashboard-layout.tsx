'use client'

import { ReactNode, useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from './sidebar'
import { TopBar } from './top-bar'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { AlertCircle, Wallet } from 'lucide-react'
import { useWallet } from '@/lib/wallet-context'

interface DashboardLayoutProps {
  children: ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter()
  const { address, mode, connecting, connectMetaMask } = useWallet()
  const [refreshKey, setRefreshKey] = useState(0)

  const handleRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1)
    window.location.reload()
  }, [])

  // If no wallet / address, show a connect prompt instead of blank page
  if (!address) {
    return (
      <div className="min-h-screen bg-background">
        <Sidebar />
        <TopBar onRefresh={handleRefresh} />
        <main className="md:ml-64 mt-16 px-4 md:px-6 py-6 max-w-7xl mx-auto">
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
            <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center">
              <Wallet className="w-10 h-10 text-accent" />
            </div>
            <div className="text-center max-w-sm">
              <h2 className="text-2xl font-bold mb-2">No Wallet Connected</h2>
              <p className="text-muted-foreground mb-6">
                Connect MetaMask or enter an address to view portfolio data.
              </p>
              <div className="flex gap-3 justify-center">
                <Button
                  className="bg-accent text-accent-foreground hover:bg-accent/90"
                  onClick={connectMetaMask}
                  disabled={connecting}
                >
                  <Wallet className="w-4 h-4 mr-2" />
                  {connecting ? 'Connecting…' : 'Connect MetaMask'}
                </Button>
                <Button variant="outline" onClick={() => router.push('/')}>
                  Go to Home
                </Button>
              </div>
            </div>
          </div>
        </main>
        <p className="md:ml-64 text-[11px] text-muted-foreground text-center py-2">
          Informational only — not financial advice.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <TopBar onRefresh={handleRefresh} />
      <main className="md:ml-64 mt-16 px-4 md:px-6 py-6 max-w-7xl mx-auto">
        {children}
      </main>
      <p className="md:ml-64 text-[11px] text-muted-foreground text-center py-2">
        Informational only — not financial advice.
      </p>
    </div>
  )
}
