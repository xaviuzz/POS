import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { app, BrowserWindow, Menu, net, protocol } from 'electron'
import { IpcListener } from '@electron-toolkit/typed-ipc/main'
import { addItem, createSale, payWithCash } from '../domain/sale'
import type { Sale } from '../domain/types'
import { readCatalog } from '../persistence/catalogRepository'
import { readEnabledPlugins, writePluginChanges } from '../persistence/pluginsRepository'
import { appendSale } from '../persistence/salesRepository'
import { readTheme } from '../persistence/themeRepository'
import type { IpcChannels } from '../shared/ipc'
import { CASHIER } from './cashier'
import { loadPlugins } from './plugins'

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'plugin',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true }
  }
])

const dataDir = app.isPackaged
  ? join(process.resourcesPath, 'data')
  : join(app.getAppPath(), 'data')
const pluginsDir = join(app.getPath('userData'), 'plugins')
const catalogPath = join(dataDir, 'catalog.json')
const themeConfigPath = join(dataDir, 'theme-config.json')
const themesDir = join(dataDir, 'themes')
const pluginsConfigPath = join(app.getPath('userData'), 'plugins.config.json')
const salesPath = join(app.getPath('userData'), 'sales.json')

const enabledIdsReady = readEnabledPlugins(pluginsConfigPath)
const pluginsReady = enabledIdsReady.then((enabledIds) =>
  loadPlugins(pluginsDir, new Set(enabledIds))
)
pluginsReady.then(({ failures }) => {
  for (const failure of failures) {
    console.warn(`[plugins] Failed to load "${failure.id}": ${failure.reason}`)
  }
})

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

ipc.handle('getEnabledPlugins', async () => {
  const { mainModules } = await pluginsReady
  return mainModules.map((module) => module.id)
})

ipc.handle('getPluginData', async (_event, pluginId, itemIds) => {
  const { mainModules } = await pluginsReady
  const plugin = mainModules.find((candidate) => candidate.id === pluginId)
  return plugin ? plugin.getData(itemIds) : {}
})

ipc.handle('getPluginManifests', async () => {
  const { mainModules, manifests } = await pluginsReady
  const loadedIds = new Set(mainModules.map((module) => module.id))
  return manifests.filter((manifest) => loadedIds.has(manifest.id))
})

ipc.handle('getInstalledPlugins', async () => {
  const [{ manifests }, enabledIds] = await Promise.all([pluginsReady, enabledIdsReady])
  const enabledSet = new Set(enabledIds)
  return manifests.map((manifest) => ({
    id: manifest.id,
    version: manifest.version,
    enabled: enabledSet.has(manifest.id)
  }))
})

ipc.handle('applyPluginChanges', async (_event, changes) => {
  await writePluginChanges(pluginsConfigPath, changes)

  if (!app.isPackaged) {
    console.warn(
      '[plugins] Saved plugin changes. Skipping self-relaunch in dev — restart `npm run dev` manually to apply them, since exiting here would also kill the Vite dev server the relaunched window depends on.'
    )
    return
  }

  app.relaunch()
  app.exit()
})

function registerPluginProtocol(): void {
  protocol.handle('plugin', (request) => {
    const url = new URL(request.url)
    const pluginId = url.host
    const relativePath = decodeURIComponent(url.pathname)
    const pluginDir = join(pluginsDir, pluginId)
    const filePath = join(pluginDir, relativePath)
    const escapesPluginDir = relative(pluginDir, filePath).startsWith('..')

    if (escapesPluginDir) {
      return new Response('Not found', { status: 404 })
    }

    return net.fetch(pathToFileURL(filePath).href)
  })
}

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
  registerPluginProtocol()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
