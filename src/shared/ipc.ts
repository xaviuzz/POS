import type { Item, PaymentResult, Sale, Theme } from '../domain/types'

export type IpcChannels = {
  getCatalog: () => Item[]
  getCurrentSale: () => Sale
  addItem: (itemId: string) => Sale
  payWithCash: () => PaymentResult
  abandonSale: () => Sale
  quit: () => void
  getTheme: () => Theme
  getEnabledPlugins: () => string[]
  getPluginData: (pluginId: string, itemIds: string[]) => Record<string, unknown>
}
