import { contextBridge } from 'electron'
import { IpcEmitter } from '@electron-toolkit/typed-ipc/renderer'
import type { IpcChannels } from '../shared/ipc'

const emitter = new IpcEmitter<IpcChannels>()

const api = {
  getCatalog: () => emitter.invoke('getCatalog'),
  getCurrentSale: () => emitter.invoke('getCurrentSale'),
  addItem: (itemId: string) => emitter.invoke('addItem', itemId),
  payWithCash: () => emitter.invoke('payWithCash'),
  abandonSale: () => emitter.invoke('abandonSale')
}

export type PosApi = typeof api

contextBridge.exposeInMainWorld('pos', api)
