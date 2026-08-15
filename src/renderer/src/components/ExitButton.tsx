export function ExitButton() {
  return (
    <button
      onClick={() => window.pos.quit()}
      className="fixed right-6 bottom-6 rounded-full bg-[var(--color-danger)] px-5 py-2 text-sm font-medium text-[var(--color-danger-text)] shadow-sm transition-colors hover:opacity-90"
    >
      Exit
    </button>
  )
}
