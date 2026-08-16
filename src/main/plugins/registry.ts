import { join } from 'node:path'
import type { PluginMainModule } from '../../shared/plugin'
import { createItemImagePlugin } from '../../../plugins/item-image/main'

export function createPluginMainModules(pluginsDir: string): PluginMainModule<unknown>[] {
  return [createItemImagePlugin(join(pluginsDir, 'item-image')) as PluginMainModule<unknown>]
}
