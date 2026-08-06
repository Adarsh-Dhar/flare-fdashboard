'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Wallet, Lock, TrendingUp, BarChart3, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react'
import { useWallet } from '@/lib/wallet-context'
import { cn } from '@/lib/utils'

export default function Page() {
  const router = useRouter()
  const {
    address,
    isConnected,
    mode,
    error,
    connecting,
    connectMetaMask,
    watchAddress,
    switchToFlare,
    chainId,
  } = useWallet()

  const [readonlyInput, setReadonlyInput] = useState('')
  const [inputError, setInputError]       = useState('')
  const [metaMaskAvailable, setMetaMaskAvailable] = useState(false)

  // Detect MetaMask on mount (client-only)
  useEffect(() => {
    const checkMetaMask = () => {
      const isClient = typeof window !== 'undefined'
      if (!isClient) return

      const eth = (window as any).ethereum
      const web3 = (window as any).web3

      // Check for MetaMask specifically or any Ethereum provider
      const hasEthereum = !!(eth || web3)
      setMetaMaskAvailable(hasEthereum)

      // Debug logging
      console.log('MetaMask detection:', {
        isClient,
        hasEthereum,
        ethereum: eth,
        isMetaMask: eth?.isMetaMask,
        web3: web3,
        providerCount: eth?.providers?.length,
        allWindowKeys: Object.keys(window).filter(k => k.toLowerCase().includes('eth') || k.toLowerCase().includes('web3'))
      })
    }

    // Check immediately
    checkMetaMask()

    // Also check after a short delay in case MetaMask injects slowly
    const timeout = setTimeout(checkMetaMask, 500)
    // And another check after 1 second
    const timeout2 = setTimeout(checkMetaMask, 1000)

    return () => {
      clearTimeout(timeout)
      clearTimeout(timeout2)
    }
  }, [])

  // If already connected/watching, go straight to dashboard
  useEffect(() => {
    if (address && mode) {
      router.push('/dashboard')
    }
  }, [address, mode, router])

  const handleConnectMetaMask = async () => {
    await connectMetaMask()
    // navigation happens via the useEffect above once address is set
  }

  const handleViewAddress = () => {
    const trimmed = readonlyInput.trim()
    if (!trimmed.startsWith('0x') || trimmed.length !== 42) {
      setInputError('Must be a valid 0x address (42 characters).')
      return
    }
    setInputError('')
    watchAddress(trimmed)
    // navigation happens via the useEffect above once address is set
  }

  const isOnFlare = chainId === 14 || chainId === 114

  return (
    <main className="min-h-screen bg-gradient-to-b from-background to-background/50 flex flex-col items-center justify-center px-4">

      {/* Header */}
      <div className="text-center mb-12 max-w-2xl">
        <div className="inline-block mb-6 px-4 py-2 rounded-full bg-accent/10 text-accent border border-accent/20">
          <span className="text-sm font-medium">Flare Summer Signal Hackathon</span>
        </div>
        <h1 className="text-5xl md:text-6xl font-bold mb-4 text-foreground">
          Flare Treasury Dashboard
        </h1>
        <p className="text-xl text-muted-foreground">
          Real-time FXRP portfolio analytics on Flare
        </p>
      </div>

      {/* Error banner from wallet context */}
      {error && (
        <Alert variant="destructive" className="mb-6 max-w-lg w-full">
          <AlertCircle className="w-4 h-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Wrong network warning */}
      {isConnected && !isOnFlare && (
        <Alert className="mb-6 max-w-lg w-full border-amber-500/30 bg-amber-500/10">
          <AlertCircle className="w-4 h-4 text-amber-400" />
          <AlertDescription className="text-amber-200 flex items-center justify-between gap-4">
            <span>MetaMask is on the wrong network. Switch to Flare/Coston2.</span>
            <Button size="sm" variant="outline" className="border-amber-500/40 text-amber-300 hover:bg-amber-500/20 shrink-0" onClick={switchToFlare}>
              Switch Network
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Cards */}
      <div className="grid md:grid-cols-2 gap-8 w-full max-w-2xl mb-12">

        {/* MetaMask card */}
        <Card className="p-8 border-border flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mb-4">
            <Wallet className="w-8 h-8 text-accent" />
          </div>
          <h2 className="text-xl font-bold mb-2">Connect Wallet</h2>
          <p className="text-sm text-muted-foreground mb-6">
            {metaMaskAvailable
              ? 'Connect your MetaMask wallet to view your live portfolio'
              : 'MetaMask extension not detected — install it to connect'}
          </p>

          {!metaMaskAvailable ? (
            <a
              href="https://metamask.io/download/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full"
            >
              <Button variant="outline" className="w-full border-border">
                Install MetaMask
              </Button>
            </a>
          ) : (
            <Button
              onClick={handleConnectMetaMask}
              disabled={connecting}
              className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {connecting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connecting…
                </>
              ) : (
                <>
                  <Wallet className="w-4 h-4 mr-2" />
                  Connect MetaMask
                </>
              )}
            </Button>
          )}

          {metaMaskAvailable && (
            <p className="text-xs text-muted-foreground mt-3">
              Read-only — no transactions are signed
            </p>
          )}
        </Card>

        {/* Read-only card */}
        <Card className="p-8 border-border flex flex-col">
          <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mb-4">
            <Lock className="w-8 h-8 text-accent" />
          </div>
          <h2 className="text-xl font-bold mb-2">View Any Address</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Enter any Flare address to explore publicly available on-chain data
          </p>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              placeholder="0x..."
              value={readonlyInput}
              onChange={(e) => { setReadonlyInput(e.target.value); setInputError('') }}
              onKeyDown={(e) => e.key === 'Enter' && handleViewAddress()}
              className="flex-1 px-4 py-2 bg-muted border border-border rounded-lg text-foreground placeholder:text-muted-foreground font-mono text-sm focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <Button
              onClick={handleViewAddress}
              className="bg-accent text-accent-foreground hover:bg-accent/90 shrink-0"
            >
              View
            </Button>
          </div>
          {inputError && <p className="text-xs text-destructive mt-1">{inputError}</p>}
        </Card>
      </div>

      {/* Feature pills */}
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {[
          { icon: TrendingUp,  label: 'Live FTSO prices' },
          { icon: Wallet,      label: 'FLR + FXRP balances' },
          { icon: BarChart3,   label: 'Protocol parameters' },
          { icon: CheckCircle2,label: 'Mint & redemption history' },
        ].map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted border border-border text-sm text-muted-foreground"
          >
            <Icon className="w-4 h-4 text-accent" />
            {label}
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        All data fetched directly on-chain · No transactions · No private keys
      </p>
      <p className="text-[11px] text-muted-foreground text-center py-2">
        Informational only — not financial advice.
      </p>
    </main>
  )
}
