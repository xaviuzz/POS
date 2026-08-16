import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { PluginManifest } from '../../shared/plugin'
import { discoverPlugins } from './discovery'

describe('discoverPlugins', () => {
  let sut: PluginsDirSut

  afterEach(() => sut.cleanup())

  it('discovers a plugin with a valid manifest', async () => {
    sut = await PluginsDirSut.create()
    await sut.withPlugin('item-image', samplePos({ id: 'item-image' }))

    const result = await sut.discover()

    expect(result.plugins).toEqual([
      { manifest: samplePos({ id: 'item-image' }), dir: join(sut.dir, 'item-image') }
    ])
    expect(result.failures).toEqual([])
  })

  it('discovers multiple plugins independently', async () => {
    sut = await PluginsDirSut.create()
    await sut.withPlugin('item-image', samplePos({ id: 'item-image' }))
    await sut.withPlugin('receipt-logo', samplePos({ id: 'receipt-logo' }))

    const result = await sut.discover()

    expect(result.plugins.map((plugin) => plugin.manifest.id).sort()).toEqual([
      'item-image',
      'receipt-logo'
    ])
  })

  it('returns an empty result when the plugins directory does not exist', async () => {
    sut = await PluginsDirSut.create()

    const result = await sut.discoverMissingDir()

    expect(result).toEqual({ plugins: [], failures: [] })
  })

  it('records a failure for a plugin missing package.json', async () => {
    sut = await PluginsDirSut.create()
    await sut.withMissingPackageJson('broken')

    const result = await sut.discover()

    expect(result.plugins).toEqual([])
    expect(result.failures).toEqual([
      { dir: join(sut.dir, 'broken'), reason: expect.stringContaining('package.json') }
    ])
  })

  it('records a failure for a plugin with malformed package.json', async () => {
    sut = await PluginsDirSut.create()
    await sut.withMalformedPackageJson('broken')

    const result = await sut.discover()

    expect(result.failures).toEqual([
      { dir: join(sut.dir, 'broken'), reason: expect.stringContaining('package.json') }
    ])
  })

  it('records a failure for a plugin whose pos field is missing required keys', async () => {
    sut = await PluginsDirSut.create()
    await sut.withPlugin('incomplete', { id: 'incomplete', version: '1.0.0' })

    const result = await sut.discover()

    expect(result.plugins).toEqual([])
    expect(result.failures).toEqual([
      { dir: join(sut.dir, 'incomplete'), reason: expect.stringContaining('pos') }
    ])
  })

  it('isolates one plugin failure from other successful discoveries', async () => {
    sut = await PluginsDirSut.create()
    await sut.withPlugin('item-image', samplePos({ id: 'item-image' }))
    await sut.withMalformedPackageJson('broken')

    const result = await sut.discover()

    expect(result.plugins.map((plugin) => plugin.manifest.id)).toEqual(['item-image'])
    expect(result.failures).toEqual([
      { dir: join(sut.dir, 'broken'), reason: expect.stringContaining('package.json') }
    ])
  })
})

class PluginsDirSut {
  private constructor(readonly dir: string) {}

  static async create(): Promise<PluginsDirSut> {
    const dir = await mkdtemp(join(tmpdir(), 'pos-plugins-'))
    return new PluginsDirSut(dir)
  }

  async withPlugin(id: string, pos: unknown): Promise<void> {
    const pluginDir = join(this.dir, id)
    await mkdir(pluginDir)
    await writeFile(join(pluginDir, 'package.json'), JSON.stringify({ name: id, pos }))
  }

  async withMissingPackageJson(id: string): Promise<void> {
    await mkdir(join(this.dir, id))
  }

  async withMalformedPackageJson(id: string): Promise<void> {
    const pluginDir = join(this.dir, id)
    await mkdir(pluginDir)
    await writeFile(join(pluginDir, 'package.json'), '{ not valid json')
  }

  discover() {
    return discoverPlugins(this.dir)
  }

  discoverMissingDir() {
    return discoverPlugins(join(this.dir, 'does-not-exist'))
  }

  async cleanup(): Promise<void> {
    await rm(this.dir, { recursive: true, force: true })
  }
}

function samplePos(overrides: Partial<PluginManifest>): PluginManifest {
  return {
    id: 'sample',
    version: '1.0.0',
    main: 'dist/main.cjs',
    renderer: 'dist/renderer.js',
    slot: 'item-card-image',
    ...overrides
  }
}
