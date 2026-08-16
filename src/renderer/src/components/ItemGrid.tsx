import type { Item } from '@domain/types'
import { ItemCardImageSlot } from '@renderer/components/ItemCardImageSlot'
import { Card, CardContent } from '@renderer/components/ui/card'
import { cn } from '@renderer/lib/utils'
import { formatPrice } from '@renderer/lib/format'
import type { PluginDataByPlugin } from '@renderer/lib/plugins'
import type { PluginRendererModule } from '@shared/plugin'

interface ItemGridProps {
  items: Item[]
  onSelect: (item: Item) => void
  disabled?: boolean
  pluginData?: PluginDataByPlugin
  rendererModules?: PluginRendererModule<unknown>[]
}

export function ItemGrid({
  items,
  onSelect,
  disabled = false,
  pluginData = {},
  rendererModules = []
}: ItemGridProps) {
  if (items.length === 0) {
    return <p className="text-sm text-[var(--color-text-muted)]">No items in the catalog.</p>
  }

  function select(item: Item) {
    if (!disabled) onSelect(item)
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <Card
          key={item.id}
          role="button"
          aria-disabled={disabled}
          tabIndex={disabled ? -1 : 0}
          onClick={() => select(item)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') select(item)
          }}
          className={cn(
            'transition-colors',
            disabled
              ? 'cursor-not-allowed opacity-50'
              : 'cursor-pointer hover:border-[var(--color-text-muted)] hover:bg-[var(--color-background)]'
          )}
        >
          <ItemCardImageSlot item={item} pluginData={pluginData} rendererModules={rendererModules} />
          <CardContent className="flex flex-col gap-1 pt-4">
            <span className="font-medium text-[var(--color-text)]">{item.name}</span>
            <span className="text-sm text-[var(--color-text-muted)]">
              {formatPrice(item.price)}
            </span>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
