'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { ethers } from 'ethers'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ConnectionMode = 'metamask' | 'readonly' | null

export interface WalletState {
  address: string | null         // currently watched address (connected or read-only)
  connectedAddress: string | null // address actually in MetaMask (null if read-only)
  isConnected: boolean           // true only when MetaMask is connected
  isReadOnly: boolean            // true when viewing a foreign address without wallet
  chainId: number | null
  mode: ConnectionMode
  error: string | null
  connecting: boolean
  // actions
  connectMetaMask: () => Promise<void>
  disconnectWallet: () => void
  watchAddress: (address: string) => void  // read-only mode
  switchToFlare: () => Promise<void>
}

// ---------------------------------------------------------------------------
// Flare / Coston2 network definitions
// ---------------------------------------------------------------------------

const FLARE_NETWORKS: Record<number, { name: string; rpcUrl: string; explorer: string }> = {
  14: {
    name: 'Flare Mainnet',
    rpcUrl: 'https://flare-api.flare.network/ext/C/rpc',
    explorer: 'https://flare-explorer.flare.network',
  },
  114: {
    name: 'Flare Testnet Coston2',
    rpcUrl: 'https://coston2-api.flare.network/ext/C/rpc',
    explorer: 'https://coston2-explorer.flare.network',
  },
}

// Chain we ask MetaMask to switch to if it's on a different network
const PREFERRED_CHAIN_ID = 114 // Coston2 testnet (change to 14 for mainnet)

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const WalletContext = createContext<WalletState | null>(null)

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext)
  if (!ctx) throw new Error('useWallet must be used inside <WalletProvider>')
  return ctx
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null)
  const [connectedAddress, setConnectedAddress] = useState<string | null>(null)
  const [chainId, setChainId] = useState<number | null>(null)
  const [mode, setMode] = useState<ConnectionMode>(null)
  const [error, setError] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(false)

  // ── Helpers ──────────────────────────────────────────────────────────────

  const getEthereum = () => {
    if (typeof window === 'undefined') return null
    const eth = (window as any).ethereum
    if (!eth) return null

    // Debug logging
    console.log('getEthereum called:', {
      hasEthereum: !!eth,
      isMetaMask: eth.isMetaMask,
      providers: eth.providers?.length,
      selectedProvider: eth.selectedProvider
    })

    // Handle multiple providers (e.g., Brave + MetaMask)
    if (eth.providers && eth.providers.length > 0) {
      // Try to find MetaMask specifically
      const metaMaskProvider = eth.providers.find((p: any) => p.isMetaMask)
      if (metaMaskProvider) {
        console.log('Using MetaMask provider from multiple providers')
        return metaMaskProvider
      }
      // Otherwise use the first available provider
      console.log('Using first available provider')
      return eth.providers[0]
    }

    return eth
  }

  // ── Restore persisted session on mount ───────────────────────────────────

  useEffect(() => {
    const storedMode    = localStorage.getItem('wallet-mode') as ConnectionMode
    const storedAddress = localStorage.getItem('wallet-address')
    const storedChain   = localStorage.getItem('wallet-chainId')

    if (storedMode === 'readonly' && storedAddress) {
      setTimeout(() => {
        setAddress(storedAddress)
        setMode('readonly')
        setChainId(storedChain ? Number(storedChain) : null)
      }, 0)
      return
    }

    if (storedMode === 'metamask') {
      // Re-check whether MetaMask still has permission (no popup)
      const eth = getEthereum()
      if (!eth) return
      eth.request({ method: 'eth_accounts' })
        .then((accounts: string[]) => {
          if (accounts.length > 0) {
            const acc = ethers.getAddress(accounts[0])
            setAddress(acc)
            setConnectedAddress(acc)
            setMode('metamask')
            setChainId(storedChain ? Number(storedChain) : null)
          } else {
            // Permission was revoked — clear storage
            localStorage.removeItem('wallet-mode')
            localStorage.removeItem('wallet-address')
          }
        })
        .catch(() => {/* silent */})
    }
  }, [])

  // ── Listen for MetaMask account / chain changes ───────────────────────────

  useEffect(() => {
    const eth = getEthereum()
    if (!eth) return

    const onAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        // User disconnected from MetaMask's side
        setAddress(null)
        setConnectedAddress(null)
        setMode(null)
        setChainId(null)
        localStorage.removeItem('wallet-mode')
        localStorage.removeItem('wallet-address')
        localStorage.removeItem('wallet-chainId')
      } else {
        const acc = ethers.getAddress(accounts[0])
        setAddress(acc)
        setConnectedAddress(acc)
        localStorage.setItem('wallet-address', acc)
      }
    }

    const onChainChanged = (chainIdHex: string) => {
      const id = parseInt(chainIdHex, 16)
      setChainId(id)
      localStorage.setItem('wallet-chainId', String(id))
    }

    eth.on('accountsChanged', onAccountsChanged)
    eth.on('chainChanged', onChainChanged)
    return () => {
      eth.removeListener('accountsChanged', onAccountsChanged)
      eth.removeListener('chainChanged', onChainChanged)
    }
  }, [])

  // ── Actions ───────────────────────────────────────────────────────────────

  const connectMetaMask = useCallback(async () => {
    setError(null)
    setConnecting(true)
    
    try {
      const eth = getEthereum()
      if (!eth) throw new Error('MetaMask not found. Please install the MetaMask extension.')

      console.log('Attempting to connect to MetaMask...')

      // Request account access — this opens the MetaMask popup
      // No timeout here - let the user take their time to approve
      const accounts: string[] = await eth.request({ method: 'eth_requestAccounts' })
      
      if (!accounts.length) throw new Error('No accounts returned from MetaMask.')

      const acc = ethers.getAddress(accounts[0])
      console.log('Connected to account:', acc)

      // Get current chain
      const chainIdHex: string = await eth.request({ method: 'eth_chainId' })
      const id = parseInt(chainIdHex, 16)
      console.log('Current chain ID:', id)

      setAddress(acc)
      setConnectedAddress(acc)
      setChainId(id)
      setMode('metamask')

      localStorage.setItem('wallet-mode',    'metamask')
      localStorage.setItem('wallet-address', acc)
      localStorage.setItem('wallet-chainId', String(id))

      console.log('MetaMask connection successful')
    } catch (err: any) {
      console.error('MetaMask connection error:', err)
      let msg = err?.message ?? 'Connection failed'
      
      // Provide more helpful error messages
      if (err.code === 4001) {
        msg = 'Connection rejected by user. Please approve the MetaMask popup.'
      } else if (err.code === -32002) {
        msg = 'MetaMask popup is already open. Please check your browser and approve or reject the request.'
      }
      
      setError(msg)
    } finally {
      setConnecting(false)
    }
  }, [])

  const disconnectWallet = useCallback(() => {
    setAddress(null)
    setConnectedAddress(null)
    setChainId(null)
    setMode(null)
    setError(null)
    localStorage.removeItem('wallet-mode')
    localStorage.removeItem('wallet-address')
    localStorage.removeItem('wallet-chainId')
  }, [])

  const watchAddress = useCallback((addr: string) => {
    const normalised = ethers.isAddress(addr) ? ethers.getAddress(addr) : null
    if (!normalised) {
      setError('Invalid Ethereum address.')
      return
    }
    setAddress(normalised)
    setConnectedAddress(null)
    setMode('readonly')
    setError(null)
    localStorage.setItem('wallet-mode',    'readonly')
    localStorage.setItem('wallet-address', normalised)
  }, [])

  const switchToFlare = useCallback(async () => {
    const eth = getEthereum()
    if (!eth) return
    const net = FLARE_NETWORKS[PREFERRED_CHAIN_ID]
    const chainHex = '0x' + PREFERRED_CHAIN_ID.toString(16)
    try {
      await eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: chainHex }] })
    } catch (switchErr: any) {
      // 4902 = chain not added yet — add it
      if (switchErr.code === 4902) {
        await eth.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: chainHex,
            chainName: net.name,
            rpcUrls: [net.rpcUrl],
            blockExplorerUrls: [net.explorer],
            nativeCurrency: { name: 'Flare', symbol: 'FLR', decimals: 18 },
          }],
        })
      }
    }
  }, [])

  // ── Derived ───────────────────────────────────────────────────────────────

  const value: WalletState = {
    address,
    connectedAddress,
    isConnected: mode === 'metamask',
    isReadOnly: mode === 'readonly',
    chainId,
    mode,
    error,
    connecting,
    connectMetaMask,
    disconnectWallet,
    watchAddress,
    switchToFlare,
  }

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}

// ---------------------------------------------------------------------------
// Utility — is the current chain a supported Flare network?
// ---------------------------------------------------------------------------
export function isFlareNetwork(chainId: number | null): boolean {
  return chainId !== null && chainId in FLARE_NETWORKS
}

export function flareNetworkName(chainId: number | null): string {
  if (chainId === null) return 'Unknown'
  return FLARE_NETWORKS[chainId]?.name ?? `Chain ${chainId}`
}
