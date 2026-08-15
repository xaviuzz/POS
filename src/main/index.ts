import { join } from 'node:path'
import { app, BrowserWindow, Menu } from 'electron'
import { IpcListener } from '@electron-toolkit/typed-ipc/main'
import { addItem, createSale, payWithCash } from '../domain/sale'
import type { Sale } from '../domain/types'
import { readCatalog } from '../persistence/catalogRepository'
import { appendSale } from '../persistence/salesRepository'
import type { IpcChannels } from '../shared/ipc'
import { CASHIER } from './cashier'

// Catalog ships with the app (read-only seed data, copied to resourcesPath
// by electron-builder's extraResources); sales are written to the per-user
// data directory so they survive app updates.
const catalogPath = app.isPackaged
  ? join(process.resourcesPath, 'data', 'catalog.json')
  : join(app.getAppPath(), 'data', 'catalog.json')
const salesPath = join(app.getPath('userData'), 'sales.json')

// The single in-progress Sale lives only in memory — it is never persisted
// until payment succeeds, and abandoning it just discards this reference.
let currentSale: Sale = createSale(CASHIER)
let paymentInFlight = false

const ipc = new IpcListener<IpcChannels>()

ipc.handle('getCatalog', () => readCatalog(catalogPath))

ipc.handle('getCurrentSale', () => currentSale)

ipc.handle('addItem', async (_event, itemId) => {
  const catalog = await readCatalog(catalogPath)
  const item = catalog.find((candidate) => candidate.id === itemId)
  if (!item) {
    throw new Error(`Unknown item: ${itemId}`)
  }
  // Price/name always come from the catalog, never from the renderer.
  currentSale = addItem(currentSale, item)
  return currentSale
})

ipc.handle('payWithCash', async () => {
  if (paymentInFlight) {
    return { ok: false, error: 'Payment already in progress' }
  }

  const saleBeingPaid = currentSale
  const result = payWithCash(saleBeingPaid)
  if (!result.ok) {
    return result
  }

  paymentInFlight = true
  try {
    await appendSale(salesPath, result.sale)
    // Only reset if nothing was added to the Sale while the write was in
    // flight — otherwise that addition would be silently discarded.
    if (currentSale === saleBeingPaid) {
      currentSale = createSale(CASHIER)
    }
    return result
  } finally {
    paymentInFlight = false
  }
})

ipc.handle('abandonSale', () => {
  currentSale = createSale(CASHIER)
  return currentSale
})

ipc.handle('quit', () => app.quit())

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1100,
    height: 800,
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(join(__dirname, '../../dist/index.html'))
  }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
