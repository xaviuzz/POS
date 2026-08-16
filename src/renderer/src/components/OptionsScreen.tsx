import { useEffect, useState } from 'react'
import type { InstalledPlugin } from '@shared/plugin'
import { ApplyPluginChangesDialog } from '@renderer/components/ApplyPluginChangesDialog'
import { PluginToggleRow } from '@renderer/components/PluginToggleRow'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'

interface OptionsScreenProps {
  onClose: () => void
}

export function OptionsScreen({ onClose }: OptionsScreenProps) {
  const [plugins, setPlugins] = useState<InstalledPlugin[]>([])
  const [pendingChanges, setPendingChanges] = useState<Record<string, boolean>>({})
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    window.pos.getInstalledPlugins().then(setPlugins)
  }, [])

  function enabledFor(plugin: InstalledPlugin): boolean {
    return pendingChanges[plugin.id] ?? plugin.enabled
  }

  function toggle(pluginId: string, enabled: boolean) {
    setPendingChanges((changes) => ({ ...changes, [pluginId]: enabled }))
  }

  function applyChanges() {
    window.pos.applyPluginChanges(pendingChanges)
  }

  const hasPendingChanges = Object.keys(pendingChanges).length > 0

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Plugins</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {plugins.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">No plugins installed.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {plugins.map((plugin) => (
                <PluginToggleRow
                  key={plugin.id}
                  plugin={plugin}
                  enabled={enabledFor(plugin)}
                  onToggle={(enabled) => toggle(plugin.id, enabled)}
                />
              ))}
            </div>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button disabled={!hasPendingChanges} onClick={() => setConfirming(true)}>
              Apply & Restart
            </Button>
          </div>
        </CardContent>
      </Card>
      {confirming && (
        <ApplyPluginChangesDialog onConfirm={applyChanges} onCancel={() => setConfirming(false)} />
      )}
    </div>
  )
}
