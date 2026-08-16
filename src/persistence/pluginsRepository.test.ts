import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readEnabledPlugins, writePluginChanges } from './pluginsRepository'

describe('writePluginChanges', () => {
  let sut: PluginsConfigSut

  afterEach(() => sut.cleanup())

  it('creates the config file when none exists yet', async () => {
    sut = await PluginsConfigSut.create()

    await sut.write({ 'item-image': true })

    expect(await sut.readEnabled()).toEqual(['item-image'])
  })

  it('flips an existing entry while preserving its options', async () => {
    sut = await PluginsConfigSut.create()
    await sut.seedConfig({ 'item-image': { enabled: true, options: { foo: 'bar' } } })

    await sut.write({ 'item-image': false })

    expect(await sut.readEnabled()).toEqual([])
    expect(await sut.readRawConfig()).toEqual({
      'item-image': { enabled: false, options: { foo: 'bar' } }
    })
  })

  it('leaves entries not included in the changes untouched', async () => {
    sut = await PluginsConfigSut.create()
    await sut.seedConfig({
      'item-image': { enabled: true, options: {} },
      'receipt-logo': { enabled: false, options: {} }
    })

    await sut.write({ 'item-image': false })

    expect(await sut.readEnabled()).toEqual([])
    expect((await sut.readRawConfig())['receipt-logo']).toEqual({ enabled: false, options: {} })
  })

  it('adds a new entry with empty options for a plugin not yet in the config', async () => {
    sut = await PluginsConfigSut.create()
    await sut.seedConfig({ 'item-image': { enabled: true, options: {} } })

    await sut.write({ 'receipt-logo': true })

    expect((await sut.readEnabled()).sort()).toEqual(['item-image', 'receipt-logo'])
    expect((await sut.readRawConfig())['receipt-logo']).toEqual({ enabled: true, options: {} })
  })
})

class PluginsConfigSut {
  private constructor(
    private readonly dir: string,
    private readonly configPath: string
  ) {}

  static async create(): Promise<PluginsConfigSut> {
    const dir = await mkdtemp(join(tmpdir(), 'pos-plugins-config-'))
    return new PluginsConfigSut(dir, join(dir, 'plugins.config.json'))
  }

  async seedConfig(config: Record<string, { enabled: boolean; options: unknown }>): Promise<void> {
    await writeFile(this.configPath, JSON.stringify(config))
  }

  write(changes: Record<string, boolean>): Promise<void> {
    return writePluginChanges(this.configPath, changes)
  }

  readEnabled(): Promise<string[]> {
    return readEnabledPlugins(this.configPath)
  }

  async readRawConfig(): Promise<Record<string, { enabled: boolean; options: unknown }>> {
    return JSON.parse(await readFile(this.configPath, 'utf-8'))
  }

  async cleanup(): Promise<void> {
    await rm(this.dir, { recursive: true, force: true })
  }
}
