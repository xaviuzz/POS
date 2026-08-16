export type PluginDataByPlugin = Record<string, Record<string, unknown>>

export async function loadPluginData(itemIds: string[]): Promise<PluginDataByPlugin> {
  const enabledPluginIds = await window.pos.getEnabledPlugins()
  const entries = await Promise.all(
    enabledPluginIds.map(
      async (pluginId) => [pluginId, await window.pos.getPluginData(pluginId, itemIds)] as const
    )
  )
  return Object.fromEntries(entries)
}
