import { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | ReactNode
  subtitle?: string
  icon?: ReactNode
  change?: number
  loading?: boolean
  className?: string
}

export function StatCard({
  label,
  value,
  subtitle,
  icon,
  change,
  loading,
  className,
}: StatCardProps) {
  return (
    <Card className={cn('p-6 bg-card border-border', className)}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          {loading ? (
            <div className="mt-2 h-8 w-24 bg-muted rounded animate-pulse" />
          ) : (
            <p className="text-2xl font-bold text-foreground mt-2">{value}</p>
          )}
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        {icon && <div className="text-accent ml-4">{icon}</div>}
      </div>
      {change !== undefined && (
        <div className="mt-4">
          <span
            className={cn(
              'text-xs font-medium',
              change > 0 ? 'text-green-500' : change < 0 ? 'text-red-500' : 'text-muted-foreground'
            )}
          >
            {change > 0 ? '+' : ''}{change.toFixed(2)}%
          </span>
        </div>
      )}
    </Card>
  )
}

export function SkeletonCard() {
  return (
    <Card className="p-6 bg-card border-border">
      <div className="space-y-4">
        <div className="h-4 w-24 bg-muted rounded animate-pulse" />
        <div className="h-8 w-32 bg-muted rounded animate-pulse" />
        <div className="h-3 w-20 bg-muted rounded animate-pulse" />
      </div>
    </Card>
  )
}
