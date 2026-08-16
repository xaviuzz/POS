import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { ExitConfirmActions } from '@renderer/components/ExitConfirmActions'

interface ExitConfirmDialogProps {
  onConfirm: () => void
  onCancel: () => void
}

export function ExitConfirmDialog({ onConfirm, onCancel }: ExitConfirmDialogProps) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Exit without finishing this sale?</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-[var(--color-text-muted)]">
            The current sale has items on it. Exiting now will discard it.
          </p>
          <ExitConfirmActions onConfirm={onConfirm} onCancel={onCancel} />
        </CardContent>
      </Card>
    </div>
  )
}
