import { useEffect, useState } from 'react'
import type { Item, Sale } from '@domain/types'
import { ExitButton } from '@renderer/components/ExitButton'
import { ItemGrid } from '@renderer/components/ItemGrid'
import { OptionsButton } from '@renderer/components/OptionsButton'
import { Receipt } from '@renderer/components/Receipt'
import { SaleSummary } from '@renderer/components/SaleSummary'
import { loadPluginData, type PluginDataByPlugin } from '@renderer/lib/plugins'
import { loadPluginRendererModules } from '@renderer/plugins/loadPluginRendererModules'
import type { PluginRendererModule } from '@shared/plugin'

export function App() {
  const [catalog, setCatalog] = useState<Item[]>([])
  const [sale, setSale] = useState<Sale | null>(null)
  const [receipt, setReceipt] = useState<Sale | null>(null)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pluginData, setPluginData] = useState<PluginDataByPlugin>({})
  const [rendererModules, setRendererModules] = useState<PluginRendererModule<unknown>[]>([])

  useEffect(() => {
    Promise.all([window.pos.getCatalog(), window.pos.getCurrentSale()])
      .then(async ([catalogItems, currentSale]) => {
        setCatalog(catalogItems)
        setSale(currentSale)
        const itemIds = catalogItems.map((item) => item.id)
        const [data, manifests] = await Promise.all([
          loadPluginData(itemIds),
          window.pos.getPluginManifests()
        ])
        setPluginData(data)
        setRendererModules(await loadPluginRendererModules(manifests))
      })
      .catch(() => setError('Failed to load the register. Please restart the app.'))
  }, [])

  async function handleSelectItem(item: Item) {
    const updated = await window.pos.addItem(item.id)
    setSale(updated)
  }

  async function handlePay() {
    setPaying(true)
    setError(null)
    try {
      const result = await window.pos.payWithCash()
      if (result.ok) {
        setReceipt(result.sale)
        setSale(await window.pos.getCurrentSale())
      } else {
        setError(result.error)
      }
    } finally {
      setPaying(false)
    }
  }

  async function handleAbandon() {
    setSale(await window.pos.abandonSale())
  }

  if (receipt) {
    return (
      <>
        <main className="h-screen bg-[var(--color-background)] p-6 pb-20">
          <Receipt sale={receipt} onNewSale={() => setReceipt(null)} />
        </main>
        <ExitButton sale={sale} />
        <OptionsButton />
      </>
    )
  }

  return (
    <>
      <main className="grid h-screen grid-cols-1 gap-6 bg-[var(--color-background)] p-6 pb-20 lg:grid-cols-[1fr_320px]">
        <section className="overflow-y-auto">
          <h1 className="mb-4 text-lg font-semibold text-[var(--color-text)]">Catalog</h1>
          <ItemGrid
            items={catalog}
            onSelect={handleSelectItem}
            disabled={paying}
            pluginData={pluginData}
            rendererModules={rendererModules}
          />
        </section>
        <section className="min-h-0">
          {sale && (
            <SaleSummary sale={sale} onPay={handlePay} onAbandon={handleAbandon} paying={paying} />
          )}
          {error && <p className="mt-3 text-sm text-[var(--color-danger)]">{error}</p>}
        </section>
      </main>
      <ExitButton sale={sale} />
      <OptionsButton />
    </>
  )
}
