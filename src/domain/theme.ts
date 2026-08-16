import type { Theme } from './types'

export const FLEXOKI_DEFAULT_THEME: Theme = {
  background: '#FFFCF0',
  surface: '#F2F0E5',
  border: '#DAD8CE',
  text: '#100F0F',
  textMuted: '#6F6E69',
  accent: '#205EA6',
  accentText: '#FFFCF0',
  danger: '#AF3029',
  dangerText: '#FFFCF0'
}

function isThemeOverrides(value: unknown): value is Partial<Theme> {
  const isObject = typeof value === 'object' && value !== null
  const isArray = Array.isArray(value)
  return isObject && !isArray
}

export function mergeTheme(overrides: unknown): Theme {
  if (!isThemeOverrides(overrides)) {
    return FLEXOKI_DEFAULT_THEME
  }
  return { ...FLEXOKI_DEFAULT_THEME, ...overrides }
}
