import type { PluginManifest, PluginRendererModule } from '@shared/plugin'

async function loadOne(manifest: PluginManifest): Promise<PluginRendererModule<unknown> | null> {
  try {
    const imported = await import(`plugin://${manifest.id}/${manifest.renderer}`)
    const module = imported.default
    if (!module || typeof module.id !== 'string' || typeof module.render !== 'function') {
      throw new Error(`Plugin "${manifest.id}" renderer bundle did not export a valid module`)
    }
    return module as PluginRendererModule<unknown>
  } catch (error) {
    console.warn(`[plugins] Failed to load renderer for "${manifest.id}":`, error)
    return null
  }
}

export async function loadPluginRendererModules(
  manifests: PluginManifest[]
): Promise<PluginRendererModule<unknown>[]> {
  const loaded = await Promise.all(manifests.map(loadOne))
  return loaded.filter((module): module is PluginRendererModule<unknown> => module !== null)
}
