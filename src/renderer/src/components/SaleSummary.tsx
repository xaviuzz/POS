import { total } from '@domain/sale'
import type { Sale } from '@domain/types'
import { LineList } from '@renderer/components/LineList'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { formatPrice } from '@renderer/lib/format'

interface SaleSummaryProps {
  sale: Sale
  onPay: () => void
  onAbandon: () => void
  paying: boolean
}

export function SaleSummary({ sale, onPay, onAbandon, paying }: SaleSummaryProps) {
  const canPay = sale.lines.length > 0 && !paying

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle>Current Sale</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        {sale.lines.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            No Lines yet — select an Item to begin.
          </p>
        ) : (
          <LineList lines={sale.lines} />
        )}

        <div className="mt-auto flex flex-col gap-3 border-t border-[var(--color-border)] pt-4">
          <div className="flex items-center justify-between text-base font-semibold">
            <span>Total</span>
            <span>{formatPrice(total(sale))}</span>
          </div>
          <Button onClick={onPay} disabled={!canPay} size="lg">
            Pay with cash
          </Button>
          <Button
            onClick={onAbandon}
            disabled={sale.lines.length === 0 || paying}
            variant="outline"
          >
            Abandon Sale
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
