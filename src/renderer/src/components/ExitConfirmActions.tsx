import { Button } from '@renderer/components/ui/button'

interface ExitConfirmActionsProps {
  onConfirm: () => void
  onCancel: () => void
}

export function ExitConfirmActions({ onConfirm, onCancel }: ExitConfirmActionsProps) {
  return (
    <div className="flex justify-end gap-3">
      <Button variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button variant="destructive" onClick={onConfirm}>
        Exit anyway
      </Button>
    </div>
  )
}
