import { formatDistanceToNow, formatISO } from 'date-fns'

export function formatUSD(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatToken(value: number, decimals: number = 4): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  })
}

export function formatAddress(address: string): string {
  if (!address || address.length < 10) return address
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

export function formatHash(hash: string): string {
  if (!hash || hash.length < 10) return hash
  return `${hash.slice(0, 10)}…${hash.slice(-8)}`
}

export function formatTime(isoString: string): string {
  try {
    return formatDistanceToNow(new Date(isoString), { addSuffix: true })
  } catch {
    return 'Unknown'
  }
}

export function formatPercent(value: number, decimals: number = 2): string {
  return `${value.toFixed(decimals)}%`
}

export function formatBIPS(bips: number): number {
  return bips / 100
}

export function formatSecondsToHuman(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  if (hours > 0) {
    return `${seconds.toLocaleString()}s (${hours}h${mins > 0 ? ` ${mins}m` : ''})`
  }
  return `${seconds.toLocaleString()}s`
}

export function truncateHash(hash: string, length: number = 8): string {
  if (!hash) return ''
  return hash.length > length ? `${hash.slice(0, length)}…` : hash
}

export function getChangeColor(change: number): string {
  if (change > 0) return 'text-green-500'
  if (change < 0) return 'text-red-500'
  return 'text-gray-500'
}

export function formatChangePercent(change: number): string {
  const sign = change > 0 ? '+' : ''
  return `${sign}${change.toFixed(2)}%`
}
