import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FLEXOKI_DEFAULT_THEME } from '../domain/theme'
import { readTheme } from './themeRepository'

let dir: string
let configPath: string
let themesDir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'pos-theme-'))
  configPath = join(dir, 'theme-config.json')
  themesDir = join(dir, 'themes')
  await mkdir(themesDir)
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

async function writeConfig(active: string): Promise<void> {
  await writeFile(configPath, JSON.stringify({ active }))
}

async function writeTheme(name: string, contents: string): Promise<void> {
  await writeFile(join(themesDir, `${name}.json`), contents)
}

describe('readTheme', () => {
  it('resolves every key from a full override', async () => {
    const fullOverride = {
      background: '#111111',
      surface: '#222222',
      border: '#333333',
      text: '#444444',
      textMuted: '#555555',
      accent: '#666666',
      accentText: '#777777',
      danger: '#888888',
      dangerText: '#999999'
    }
    await writeConfig('brand')
    await writeTheme('brand', JSON.stringify(fullOverride))

    const theme = await readTheme(configPath, themesDir)

    expect(theme).toEqual(fullOverride)
  })

  it('falls back to defaults for keys a partial override omits', async () => {
    await writeConfig('brand')
    await writeTheme('brand', JSON.stringify({ accent: '#0000FF' }))

    const theme = await readTheme(configPath, themesDir)

    expect(theme).toEqual({ ...FLEXOKI_DEFAULT_THEME, accent: '#0000FF' })
  })

  it('falls back to defaults when the active theme file is missing', async () => {
    await writeConfig('ghost')

    const theme = await readTheme(configPath, themesDir)

    expect(theme).toEqual(FLEXOKI_DEFAULT_THEME)
  })

  it('falls back to defaults when the active theme file has malformed JSON', async () => {
    await writeConfig('brand')
    await writeTheme('brand', '{ not valid json')

    const theme = await readTheme(configPath, themesDir)

    expect(theme).toEqual(FLEXOKI_DEFAULT_THEME)
  })

  it('falls back to defaults when theme-config.json is missing', async () => {
    const theme = await readTheme(configPath, themesDir)

    expect(theme).toEqual(FLEXOKI_DEFAULT_THEME)
  })

  it('falls back to defaults when theme-config.json has malformed JSON', async () => {
    await writeFile(configPath, '{ not valid json')

    const theme = await readTheme(configPath, themesDir)

    expect(theme).toEqual(FLEXOKI_DEFAULT_THEME)
  })
})
