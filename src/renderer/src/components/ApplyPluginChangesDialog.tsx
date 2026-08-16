import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { ApplyPluginChangesActions } from '@renderer/components/ApplyPluginChangesActions'

interface ApplyPluginChangesDialogProps {
  onConfirm: () => void
  onCancel: () => void
}

export function ApplyPluginChangesDialog({ onConfirm, onCancel }: ApplyPluginChangesDialogProps) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Apply plugin changes and restart?</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-[var(--color-text-muted)]">
            The app will restart now to apply your plugin changes.
          </p>
          <ApplyPluginChangesActions onConfirm={onConfirm} onCancel={onCancel} />
        </CardContent>
      </Card>
    </div>
  )
}
