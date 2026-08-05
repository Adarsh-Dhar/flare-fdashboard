'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Calculator, AlertCircle, CheckCircle2, XCircle } from 'lucide-react'
import { getRedemptionEstimate } from '@/lib/api'
import { formatToken } from '@/lib/format'
import { RedemptionEstimate } from '@/lib/types'

export function RedemptionCalculator() {
  const [amount, setAmount] = useState('')
  const [estimate, setEstimate] = useState<RedemptionEstimate | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCalculate = async () => {
    const parsed = Number(amount)
    if (!amount || !Number.isFinite(parsed) || parsed <= 0) {
      setError('Enter a positive XRP amount.')
      setEstimate(null)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const data = await getRedemptionEstimate(parsed)
      setEstimate(data)
    } catch (err: any) {
      setError(err?.message ?? 'Failed to calculate redemption estimate.')
      setEstimate(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="p-6 border-border">
      <div className="flex items-center gap-2 mb-1">
        <Calculator className="w-5 h-5 text-accent" />
        <h2 className="text-lg font-bold">Redemption Cost Calculator</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Estimate lots required, redemption fee, and reservation-fee reference for redeeming FXRP back to XRP.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          placeholder="Amount of XRP to redeem"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCalculate()}
          className="flex-1 h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <Button onClick={handleCalculate} disabled={loading}>
          {loading ? 'Calculating…' : 'Calculate'}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="mt-4">
          <AlertCircle className="w-4 h-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {estimate && !error && (
        <div className="mt-6 space-y-4">
          <div
            className={`flex items-center gap-2 text-sm ${
              estimate.meetsMinimum ? 'text-green-500' : 'text-amber-500'
            }`}
          >
            {estimate.meetsMinimum ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <XCircle className="w-4 h-4" />
            )}
            {estimate.meetsMinimum
              ? 'Meets the minimum redeemable amount'
              : `Below the minimum redeemable amount (${formatToken(estimate.minimumRedeemXrp, 2)} XRP)`}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Lots Required</p>
              <p className="font-mono text-lg mt-1">{estimate.lots}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Redemption Fee</p>
              <p className="font-mono text-lg mt-1">
                {formatToken(estimate.redemptionFeeXrp, 4)} XRP
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Fee Rate</p>
              <p className="font-mono text-lg mt-1">{estimate.redemptionFeePct.toFixed(2)}%</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Reservation Fee Ref.</p>
              <p className="font-mono text-lg mt-1">
                {formatToken(estimate.reservationFeeForEquivalentLotsFlr, 4)} FLR
              </p>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Lot size is {formatToken(estimate.lotSizeXrp, 2)} XRP — the reservation fee is a reference value from the
            equivalent collateral-reservation call and is not charged on redemption itself.
          </p>
        </div>
      )}
    </Card>
  )
}
