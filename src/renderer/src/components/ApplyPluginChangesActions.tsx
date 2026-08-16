import { Button } from '@renderer/components/ui/button'

interface ApplyPluginChangesActionsProps {
  onConfirm: () => void
  onCancel: () => void
}

export function ApplyPluginChangesActions({
  onConfirm,
  onCancel
}: ApplyPluginChangesActionsProps) {
  return (
    <div className="flex justify-end gap-3">
      <Button variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button variant="destructive" onClick={onConfirm}>
        Apply & Restart
      </Button>
    </div>
  )
}
