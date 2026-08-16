import { join } from 'node:path'
import { app, BrowserWindow, Menu } from 'electron'
import { IpcListener } from '@electron-toolkit/typed-ipc/main'
import { addItem, createSale, payWithCash } from '../domain/sale'
import type { Sale } from '../domain/types'
import { readCatalog } from '../persistence/catalogRepository'
import { readEnabledPlugins } from '../persistence/pluginsRepository'
import { appendSale } from '../persistence/salesRepository'
import { readTheme } from '../persistence/themeRepository'
import type { IpcChannels } from '../shared/ipc'
import { CASHIER } from './cashier'
import { createPluginMainModules } from './plugins/registry'

const dataDir = app.isPackaged
  ? join(process.resourcesPath, 'data')
  : join(app.getAppPath(), 'data')
const pluginsDir = app.isPackaged
  ? join(process.resourcesPath, 'plugins')
  : join(app.getAppPath(), 'plugins')
const catalogPath = join(dataDir, 'catalog.json')
const themeConfigPath = join(dataDir, 'theme-config.json')
const themesDir = join(dataDir, 'themes')
const pluginsConfigPath = join(dataDir, 'plugins.config.json')
const salesPath = join(app.getPath('userData'), 'sales.json')

const pluginMainModules = createPluginMainModules(pluginsDir)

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

ipc.handle('getTheme', () => readTheme(themeConfigPath, themesDir))

ipc.handle('getEnabledPlugins', () => readEnabledPlugins(pluginsConfigPath))

ipc.handle('getPluginData', (_event, pluginId, itemIds) => {
  const plugin = pluginMainModules.find((candidate) => candidate.id === pluginId)
  return plugin ? plugin.getData(itemIds) : Promise.resolve({})
})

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
