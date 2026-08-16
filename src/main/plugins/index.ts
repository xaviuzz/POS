import { basename } from 'node:path'
import type { InstalledPlugin, PluginManifest, PluginMainModule } from '../../shared/plugin'
import { discoverPlugins } from './discovery'
import { loadPluginMainModule } from './loading'

export interface PluginLoadFailure {
  id: string
  reason: string
}

export interface PluginsLoadResult {
  mainModules: PluginMainModule<unknown>[]
  manifests: PluginManifest[]
  failures: PluginLoadFailure[]
}

export async function loadPlugins(
  pluginsDir: string,
  enabledIds: ReadonlySet<string>
): Promise<PluginsLoadResult> {
  const { plugins, failures: discoveryFailures } = await discoverPlugins(pluginsDir)

  const failures: PluginLoadFailure[] = discoveryFailures.map((failure) => ({
    id: basename(failure.dir),
    reason: failure.reason
  }))
  const manifests = plugins.map((plugin) => plugin.manifest)
  const mainModules: PluginMainModule<unknown>[] = []

  for (const { manifest, dir } of plugins) {
    if (!enabledIds.has(manifest.id)) continue

    try {
      mainModules.push(await loadPluginMainModule(manifest, dir))
    } catch (error) {
      failures.push({
        id: manifest.id,
        reason: error instanceof Error ? error.message : String(error)
      })
    }
  }

  return { mainModules, manifests, failures }
}

export function toInstalledPlugins(
  manifests: PluginManifest[],
  failures: PluginLoadFailure[],
  enabledIds: ReadonlySet<string>
): InstalledPlugin[] {
  const failureReasons = new Map(failures.map((failure) => [failure.id, failure.reason]))
  const manifestIds = new Set(manifests.map((manifest) => manifest.id))

  const fromManifests: InstalledPlugin[] = manifests.map((manifest) => ({
    id: manifest.id,
    version: manifest.version,
    enabled: enabledIds.has(manifest.id),
    failureReason: failureReasons.get(manifest.id) ?? null
  }))

  const fromDiscoveryFailures: InstalledPlugin[] = failures
    .filter((failure) => !manifestIds.has(failure.id))
    .map((failure) => ({
      id: failure.id,
      version: null,
      enabled: false,
      failureReason: failure.reason
    }))

  return [...fromManifests, ...fromDiscoveryFailures]
}
