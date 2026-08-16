import type { ReactNode } from 'react'
import type { Item } from '../domain/types'

export interface PluginMainModule<TData> {
  id: string
  getData: (itemIds: string[]) => Promise<Record<string, TData>>
}

export interface PluginRendererModule<TData> {
  id: string
  render: (item: Item, data: TData) => ReactNode
}

export interface PluginManifest {
  id: string
  version: string
  main: string
  renderer: string
  slot: string
}

export interface InstalledPlugin {
  id: string
  version: string | null
  enabled: boolean
  failureReason: string | null
}
