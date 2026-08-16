import { readFile, writeFile } from 'node:fs/promises'

interface PluginConfig {
  enabled: boolean
  options: Record<string, unknown>
}

type PluginsConfig = Record<string, PluginConfig>

async function readConfig(configPath: string): Promise<PluginsConfig> {
  try {
    return JSON.parse(await readFile(configPath, 'utf-8')) as PluginsConfig
  } catch (error) {
    console.warn(`[plugins] Failed to read ${configPath}:`, error)
    return {}
  }
}

export async function readEnabledPlugins(configPath: string): Promise<string[]> {
  const config = await readConfig(configPath)
  return Object.entries(config)
    .filter(([, pluginConfig]) => pluginConfig.enabled)
    .map(([id]) => id)
}

export async function writePluginChanges(
  configPath: string,
  changes: Record<string, boolean>
): Promise<void> {
  const config = await readConfig(configPath)
  for (const [id, enabled] of Object.entries(changes)) {
    config[id] = { enabled, options: config[id]?.options ?? {} }
  }
  await writeFile(configPath, JSON.stringify(config, null, 2))
}
