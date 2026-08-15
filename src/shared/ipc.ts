import type { Item, PaymentResult, Sale } from '../domain/types'

/** Typed IPC contract shared between main and the preload/renderer. */
export type IpcChannels = {
  getCatalog: () => Item[]
  getCurrentSale: () => Sale
  addItem: (itemId: string) => Sale
  payWithCash: () => PaymentResult
  abandonSale: () => Sale
  quit: () => void
}
