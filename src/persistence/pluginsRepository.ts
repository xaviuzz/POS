import { readFile } from 'node:fs/promises'

interface PluginConfig {
  enabled: boolean
  options: Record<string, unknown>
}

type PluginsConfig = Record<string, PluginConfig>

export async function readEnabledPlugins(configPath: string): Promise<string[]> {
  try {
    const config = JSON.parse(await readFile(configPath, 'utf-8')) as PluginsConfig
    return Object.entries(config)
      .filter(([, pluginConfig]) => pluginConfig.enabled)
      .map(([id]) => id)
  } catch (error) {
    console.warn(`[plugins] Failed to read ${configPath}:`, error)
    return []
  }
}
