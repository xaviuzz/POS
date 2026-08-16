import { useState } from 'react'
import { hasItems } from '@domain/sale'
import type { Sale } from '@domain/types'
import { ExitConfirmDialog } from '@renderer/components/ExitConfirmDialog'

interface ExitButtonProps {
  sale: Sale | null
}

export function ExitButton({ sale }: ExitButtonProps) {
  const [confirming, setConfirming] = useState(false)

  function handleClick() {
    if (!sale || !hasItems(sale)) {
      window.pos.quit()
      return
    }

    setConfirming(true)
  }

  return (
    <>
      <button
        onClick={handleClick}
        className="fixed right-6 bottom-6 rounded-full bg-[var(--color-danger)] px-5 py-2 text-sm font-medium text-[var(--color-danger-text)] shadow-sm transition-colors hover:opacity-90"
      >
        Exit
      </button>
      {confirming && (
        <ExitConfirmDialog
          onConfirm={() => window.pos.quit()}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  )
}
