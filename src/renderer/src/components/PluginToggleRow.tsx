import type { InstalledPlugin } from '@shared/plugin'

interface PluginToggleRowProps {
  plugin: InstalledPlugin
  enabled: boolean
  onToggle: (enabled: boolean) => void
}

export function PluginToggleRow({ plugin, enabled, onToggle }: PluginToggleRowProps) {
  return (
    <label className="flex items-center justify-between gap-4 rounded-md border border-[var(--color-border)] p-3">
      <span className="flex flex-col">
        <span className="text-sm font-medium text-[var(--color-text)]">{plugin.id}</span>
        {plugin.version && (
          <span className="text-xs text-[var(--color-text-muted)]">v{plugin.version}</span>
        )}
        {plugin.failureReason && (
          <span className="text-xs text-[var(--color-danger)]" title={plugin.failureReason}>
            Failed to load
          </span>
        )}
      </span>
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => onToggle(e.target.checked)}
        className="h-5 w-5 accent-[var(--color-accent)]"
      />
    </label>
  )
}
