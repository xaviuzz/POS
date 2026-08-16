import { join } from 'node:path'
import type { PluginManifest, PluginMainModule } from '../../shared/plugin'

export function toPluginMainModule(
  manifest: PluginManifest,
  pluginDir: string,
  imported: unknown
): PluginMainModule<unknown> {
  const factory = (imported as { default?: unknown } | null)?.default
  if (typeof factory !== 'function') {
    throw new Error(`Plugin "${manifest.id}" main bundle has no default export function`)
  }

  const instance = (factory as (dir: string) => unknown)(pluginDir) as
    | Partial<PluginMainModule<unknown>>
    | null
    | undefined
  if (!instance || typeof instance.id !== 'string' || typeof instance.getData !== 'function') {
    throw new Error(
      `Plugin "${manifest.id}" main bundle's default export did not return a valid plugin module`
    )
  }

  return instance as PluginMainModule<unknown>
}

export async function loadPluginMainModule(
  manifest: PluginManifest,
  pluginDir: string
): Promise<PluginMainModule<unknown>> {
  const entryPath = join(pluginDir, manifest.main)
  const imported = require(entryPath)
  return toPluginMainModule(manifest, pluginDir, imported)
}
