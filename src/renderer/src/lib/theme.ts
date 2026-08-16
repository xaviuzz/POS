import type { Theme } from '@domain/types'

const CSS_VARIABLE_NAMES: Record<keyof Theme, string> = {
  background: '--color-background',
  surface: '--color-surface',
  border: '--color-border',
  text: '--color-text',
  textMuted: '--color-text-muted',
  accent: '--color-accent',
  accentText: '--color-accent-text',
  danger: '--color-danger',
  dangerText: '--color-danger-text'
}

export function applyTheme(theme: Theme): void {
  for (const [key, cssVariable] of Object.entries(CSS_VARIABLE_NAMES) as [keyof Theme, string][]) {
    document.documentElement.style.setProperty(cssVariable, theme[key])
  }
}
