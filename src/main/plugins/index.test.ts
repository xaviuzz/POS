import { describe, expect, it } from 'vitest'
import type { PluginManifest } from '../../shared/plugin'
import { toInstalledPlugins, type PluginLoadFailure } from './index'

describe('toInstalledPlugins', () => {
  it('lists a discovered plugin as enabled or disabled per the config', () => {
    const sut = new InstalledPluginsSut()
    sut.withManifest(manifestFor('item-image'))
    sut.withEnabled('item-image')

    expect(sut.list()).toEqual([
      { id: 'item-image', version: '1.0.0', enabled: true, failureReason: null }
    ])
  })

  it('defaults a discovered plugin with no config entry to disabled', () => {
    const sut = new InstalledPluginsSut()
    sut.withManifest(manifestFor('item-image'))

    expect(sut.list()).toEqual([
      { id: 'item-image', version: '1.0.0', enabled: false, failureReason: null }
    ])
  })

  it('attaches a load failure reason to the plugin it belongs to', () => {
    const sut = new InstalledPluginsSut()
    sut.withManifest(manifestFor('item-image'))
    sut.withEnabled('item-image')
    sut.withFailure('item-image', 'main bundle threw on import')

    expect(sut.list()).toEqual([
      {
        id: 'item-image',
        version: '1.0.0',
        enabled: true,
        failureReason: 'main bundle threw on import'
      }
    ])
  })

  it('lists a discovery failure with no manifest as a disabled, versionless entry', () => {
    const sut = new InstalledPluginsSut()
    sut.withFailure('broken', 'package.json is missing a valid "pos" field')

    expect(sut.list()).toEqual([
      {
        id: 'broken',
        version: null,
        enabled: false,
        failureReason: 'package.json is missing a valid "pos" field'
      }
    ])
  })

  it('lists discovered and failed plugins together', () => {
    const sut = new InstalledPluginsSut()
    sut.withManifest(manifestFor('item-image'))
    sut.withEnabled('item-image')
    sut.withFailure('broken', 'package.json is missing a valid "pos" field')

    expect(sut.list().map((plugin) => plugin.id).sort()).toEqual(['broken', 'item-image'])
  })
})

class InstalledPluginsSut {
  private readonly manifests: PluginManifest[] = []
  private readonly failures: PluginLoadFailure[] = []
  private readonly enabledIds = new Set<string>()

  withManifest(manifest: PluginManifest): void {
    this.manifests.push(manifest)
  }

  withEnabled(id: string): void {
    this.enabledIds.add(id)
  }

  withFailure(id: string, reason: string): void {
    this.failures.push({ id, reason })
  }

  list() {
    return toInstalledPlugins(this.manifests, this.failures, this.enabledIds)
  }
}

function manifestFor(id: string): PluginManifest {
  return {
    id,
    version: '1.0.0',
    main: 'dist/main.cjs',
    renderer: 'dist/renderer.js',
    slot: 'item-card-image'
  }
}
