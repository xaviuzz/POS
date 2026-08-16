import { describe, expect, it } from 'vitest'
import type { PluginManifest, PluginMainModule } from '../../shared/plugin'
import { toPluginMainModule } from './loading'

describe('toPluginMainModule', () => {
  it('returns the module produced by a valid default-export factory', () => {
    const sut = new MainModuleClassificationSut()
    const module: PluginMainModule<unknown> = { id: 'sample', getData: async () => ({}) }

    const classified = sut.classify({ default: () => module })

    expect(classified).toBe(module)
  })

  it('passes the plugin directory through to the factory', () => {
    const sut = new MainModuleClassificationSut()
    let receivedDir: string | null = null

    sut.classify({
      default: (dir: string) => {
        receivedDir = dir
        return { id: 'sample', getData: async () => ({}) }
      }
    })

    expect(receivedDir).toBe(sut.pluginDir)
  })

  it('throws when the bundle has no default export', () => {
    const sut = new MainModuleClassificationSut()

    expect(() => sut.classify({})).toThrow(/no default export/)
  })

  it('throws when the default export is not a function', () => {
    const sut = new MainModuleClassificationSut()

    expect(() => sut.classify({ default: 'not-a-function' })).toThrow(/no default export/)
  })

  it('throws when the factory returns nothing', () => {
    const sut = new MainModuleClassificationSut()

    expect(() => sut.classify({ default: () => null })).toThrow(/did not return a valid/)
  })

  it('throws when the factory returns an object missing getData', () => {
    const sut = new MainModuleClassificationSut()

    expect(() => sut.classify({ default: () => ({ id: 'sample' }) })).toThrow(
      /did not return a valid/
    )
  })
})

class MainModuleClassificationSut {
  readonly pluginDir = '/plugins/sample'
  private readonly manifest: PluginManifest = {
    id: 'sample',
    version: '1.0.0',
    main: 'dist/main.cjs',
    renderer: 'dist/renderer.js',
    slot: 'item-card-image'
  }

  classify(imported: unknown): PluginMainModule<unknown> {
    return toPluginMainModule(this.manifest, this.pluginDir, imported)
  }
}
