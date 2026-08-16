import type { Item } from '@domain/types'
import type { PluginDataByPlugin } from '@renderer/lib/plugins'
import type { PluginRendererModule } from '@shared/plugin'

interface ItemCardImageSlotProps {
  item: Item
  pluginData: PluginDataByPlugin
  rendererModules: PluginRendererModule<unknown>[]
}

export function ItemCardImageSlot({ item, pluginData, rendererModules }: ItemCardImageSlotProps) {
  const module = rendererModules.find((candidate) => candidate.id in pluginData)
  if (!module) return null
  return <>{module.render(item, pluginData[module.id][item.id])}</>
}
