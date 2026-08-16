import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { FLEXOKI_DEFAULT_THEME, mergeTheme } from '../domain/theme'
import type { Theme } from '../domain/types'

interface ThemeConfig {
  active: string
}

async function readJson(filePath: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(filePath, 'utf-8'))
  } catch (error) {
    console.warn(`[theme] Failed to read ${filePath}:`, error)
    return null
  }
}

export async function readTheme(configPath: string, themesDir: string): Promise<Theme> {
  const config = (await readJson(configPath)) as Partial<ThemeConfig> | null
  if (!config || typeof config.active !== 'string') {
    return FLEXOKI_DEFAULT_THEME
  }

  const themeData = await readJson(join(themesDir, `${config.active}.json`))
  return mergeTheme(themeData)
}
