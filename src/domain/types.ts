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
  completedAt: Date | null
}

export type PaymentResult = { ok: true; sale: Sale } | { ok: false; error: string }

export interface Theme {
  background: string
  surface: string
  border: string
  text: string
  textMuted: string
  accent: string
  accentText: string
  danger: string
  dangerText: string
}
