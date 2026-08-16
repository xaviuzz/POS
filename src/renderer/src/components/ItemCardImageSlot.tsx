import type { Item } from '@domain/types'
import type { PluginDataByPlugin } from '@renderer/lib/plugins'
import { pluginRendererModules } from '@renderer/plugins/registry'

interface ItemCardImageSlotProps {
  item: Item
  pluginData: PluginDataByPlugin
}

export function ItemCardImageSlot({ item, pluginData }: ItemCardImageSlotProps) {
  const module = pluginRendererModules.find((candidate) => candidate.id in pluginData)
  if (!module) return null
  return <>{module.render(item, pluginData[module.id][item.id])}</>
}
