'use client'

import { useState } from 'react'
import { Copy, RefreshCw, LogOut, Wallet, Eye, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatAddress } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useWallet, isFlareNetwork, flareNetworkName } from '@/lib/wallet-context'
import { ethers } from 'ethers'

interface TopBarProps {
  onRefresh?: () => void
}

export function TopBar({ onRefresh }: TopBarProps) {
  const {
    address,
    isConnected,
    isReadOnly,
    chainId,
    connecting,
    connectMetaMask,
    disconnectWallet,
    watchAddress,
    switchToFlare,
  } = useWallet()

  const [copied, setCopied]                       = useState(false)
  const [showWatchDialog, setShowWatchDialog]     = useState(false)
  const [inputAddress, setInputAddress]           = useState('')
  const [inputError, setInputError]               = useState('')

  const handleCopy = () => {
    if (!address) return
    navigator.clipboard.writeText(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleWatchSubmit = () => {
    const trimmed = inputAddress.trim()
    if (!ethers.isAddress(trimmed)) {
      setInputError('Invalid address — must be 0x… (42 chars)')
      return
    }
    watchAddress(trimmed)
    setShowWatchDialog(false)
    setInputAddress('')
    setInputError('')
  }

  // Network badge colour
  const onFlare = isFlareNetwork(chainId)
  const networkLabel = address
    ? (isConnected ? flareNetworkName(chainId) : 'Read-only')
    : null

  const networkColor = isConnected && onFlare
    ? 'bg-green-500/20 text-green-400 border-green-500/30'
    : isConnected && !onFlare
    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    : 'bg-blue-500/20 text-blue-400 border-blue-500/30'

  return (
    <>
      <div className="fixed top-0 left-0 right-0 md:left-64 bg-card border-b border-border h-16 z-30">
        <div className="flex items-center justify-between h-full px-4 md:px-6">

          {/* Left — address + network badge */}
          <div className="flex items-center gap-3 min-w-0">
            {address ? (
              <>
                <button
                  onClick={handleCopy}
                  className="text-sm text-muted-foreground hover:text-foreground font-mono flex items-center gap-2 px-3 py-2 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
                  title={address}
                >
                  {isReadOnly
                    ? <Eye className="w-3 h-3 shrink-0 text-blue-400" />
                    : <Wallet className="w-3 h-3 shrink-0 text-green-400" />
                  }
                  {formatAddress(address)}
                  {copied ? (
                    <span className="text-xs text-green-400">Copied!</span>
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>

                {networkLabel && (
                  <div className={cn('text-xs font-medium px-3 py-1.5 rounded-full border hidden sm:flex items-center gap-1.5', networkColor)}>
                    {isConnected && !onFlare && (
                      <AlertTriangle className="w-3 h-3" />
                    )}
                    {networkLabel}
                  </div>
                )}

                {/* Wrong network prompt */}
                {isConnected && !onFlare && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={switchToFlare}
                    className="text-xs border-amber-500/40 text-amber-400 hover:bg-amber-500/10 hidden md:flex"
                  >
                    Switch to Flare
                  </Button>
                )}
              </>
            ) : (
              <span className="text-sm text-muted-foreground">Not connected</span>
            )}
          </div>

          {/* Right — actions */}
          <div className="flex items-center gap-2 shrink-0">
            {onRefresh && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onRefresh}
                className="text-muted-foreground hover:text-foreground"
                title="Refresh data"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            )}

            {/* Read-only: show Watch Address button */}
            {isReadOnly && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowWatchDialog(true)}
                className="border-border text-muted-foreground hover:text-foreground"
              >
                <Eye className="w-3 h-3 mr-1.5" />
                Change Address
              </Button>
            )}

            {/* MetaMask connected: show Disconnect */}
            {isConnected && (
              <Button
                variant="outline"
                size="sm"
                onClick={disconnectWallet}
                className="border-border text-muted-foreground hover:text-destructive hover:border-destructive/50"
              >
                <LogOut className="w-3 h-3 mr-1.5" />
                Disconnect
              </Button>
            )}

            {/* Not connected at all: show Connect button */}
            {!address && (
              <Button
                size="sm"
                onClick={connectMetaMask}
                disabled={connecting}
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                <Wallet className="w-3 h-3 mr-1.5" />
                {connecting ? 'Connecting…' : 'Connect'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Watch-address dialog */}
      {showWatchDialog && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md w-full shadow-2xl">
            <h2 className="text-lg font-bold mb-1">Watch an Address</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Enter any Flare address to view its on-chain data (read-only).
            </p>
            <input
              type="text"
              placeholder="0x..."
              autoFocus
              value={inputAddress}
              onChange={(e) => { setInputAddress(e.target.value); setInputError('') }}
              onKeyDown={(e) => e.key === 'Enter' && handleWatchSubmit()}
              className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground placeholder:text-muted-foreground font-mono text-sm mb-2 focus:outline-none focus:ring-1 focus:ring-accent"
            />
            {inputError && <p className="text-xs text-destructive mb-3">{inputError}</p>}
            <div className="flex gap-2 mt-1">
              <Button
                variant="outline"
                onClick={() => { setShowWatchDialog(false); setInputError(''); setInputAddress('') }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleWatchSubmit}
                className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90"
              >
                Watch
              </Button>
            </div>

            {/* Divider + MetaMask connect option */}
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="flex-1 h-px bg-border" />
            </div>
            <Button
              variant="outline"
              className="w-full border-accent/40 text-accent hover:bg-accent/10"
              onClick={async () => { setShowWatchDialog(false); await connectMetaMask() }}
              disabled={connecting}
            >
              <Wallet className="w-3 h-3 mr-2" />
              {connecting ? 'Connecting…' : 'Connect MetaMask instead'}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
