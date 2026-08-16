import { useState } from 'react'
import { OptionsScreen } from '@renderer/components/OptionsScreen'

export function OptionsButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed left-6 bottom-6 rounded-full bg-[var(--color-surface)] px-5 py-2 text-sm font-medium text-[var(--color-text)] shadow-sm transition-colors hover:opacity-90"
      >
        Options
      </button>
      {open && <OptionsScreen onClose={() => setOpen(false)} />}
    </>
  )
}
