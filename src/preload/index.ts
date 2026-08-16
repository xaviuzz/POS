import { contextBridge, ipcRenderer } from 'electron'
import type { IpcChannels } from '../shared/ipc'

type PosApiContract = {
  [K in keyof IpcChannels]: (
    ...args: Parameters<IpcChannels[K]>
  ) => Promise<ReturnType<IpcChannels[K]>>
}

const api: PosApiContract = {
  getCatalog: () => ipcRenderer.invoke('getCatalog'),
  getCurrentSale: () => ipcRenderer.invoke('getCurrentSale'),
  addItem: (itemId: string) => ipcRenderer.invoke('addItem', itemId),
  payWithCash: () => ipcRenderer.invoke('payWithCash'),
  abandonSale: () => ipcRenderer.invoke('abandonSale'),
  quit: () => ipcRenderer.invoke('quit'),
  getTheme: () => ipcRenderer.invoke('getTheme'),
  getEnabledPlugins: () => ipcRenderer.invoke('getEnabledPlugins'),
  getPluginData: (pluginId: string, itemIds: string[]) =>
    ipcRenderer.invoke('getPluginData', pluginId, itemIds),
  getPluginManifests: () => ipcRenderer.invoke('getPluginManifests'),
  getInstalledPlugins: () => ipcRenderer.invoke('getInstalledPlugins'),
  applyPluginChanges: (changes: Record<string, boolean>) =>
    ipcRenderer.invoke('applyPluginChanges', changes)
}

export type PosApi = typeof api

contextBridge.exposeInMainWorld('pos', api)
