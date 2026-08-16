import type { Item, PaymentResult, Sale } from './types'

export function createSale(cashier: string): Sale {
  return { cashier, lines: [], completedAt: null }
}

export function addItem(sale: Sale, item: Item): Sale {
  const existing = sale.lines.find((line) => line.item.id === item.id)

  const lines = existing
    ? sale.lines.map((line) =>
        line.item.id === item.id ? { ...line, quantity: line.quantity + 1 } : line
      )
    : [...sale.lines, { item, quantity: 1 }]

  return { ...sale, lines }
}

export function total(sale: Sale): number {
  return sale.lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0)
}

export function hasItems(sale: Sale): boolean {
  return sale.lines.length > 0
}

export function payWithCash(sale: Sale, now: Date = new Date()): PaymentResult {
  if (!hasItems(sale)) {
    return { ok: false, error: 'Cannot take payment on a Sale with no Lines' }
  }

  return { ok: true, sale: { ...sale, completedAt: now } }
}
