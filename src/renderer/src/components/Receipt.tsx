import { total } from '@domain/sale'
import type { Sale } from '@domain/types'
import { LineList } from '@renderer/components/LineList'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { formatPrice, formatTimestamp } from '@renderer/lib/format'

interface ReceiptProps {
  sale: Sale
  onNewSale: () => void
}

export function Receipt({ sale, onNewSale }: ReceiptProps) {
  return (
    <div className="flex h-full items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Receipt</CardTitle>
          {sale.completedAt && (
            <p className="text-xs text-slate-500">{formatTimestamp(sale.completedAt)}</p>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <LineList lines={sale.lines} />
          <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-semibold">
            <span>Total</span>
            <span>{formatPrice(total(sale))}</span>
          </div>
          <p className="text-sm text-slate-500">Cashier: {sale.cashier}</p>
          <Button onClick={onNewSale} size="lg">
            Start next Sale
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
