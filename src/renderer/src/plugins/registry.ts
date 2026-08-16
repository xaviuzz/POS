import type { PluginRendererModule } from '@shared/plugin'
import itemImage from '../../../../plugins/item-image/renderer'

export const pluginRendererModules: PluginRendererModule<unknown>[] = [
  itemImage as PluginRendererModule<unknown>
]
