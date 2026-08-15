export interface Item {
  id: string
  name: string
  price: number
}

export interface Line {
  item: Item
  quantity: number
}

export interface Sale {
  cashier: string
  lines: Line[]
  /** Set once payment is taken; null while the Sale is in progress. */
  completedAt: Date | null
}

export type PaymentResult = { ok: true; sale: Sale } | { ok: false; error: string }
