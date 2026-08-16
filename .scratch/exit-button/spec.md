# Remove native menu bar, add in-app exit control

Status: done

## Problem Statement

Electron's default native OS menu bar (File/Edit/View/Window/Help) is active by default since nothing currently suppresses it, cluttering a single-purpose POS register screen with menu items the cashier never needs — and there's no in-app way to close the register besides the OS window controls.

## Solution

Suppress the native menu entirely and add a small in-app exit button that quits the app, with a themed confirmation prompt when quitting would discard an in-progress sale.

## User Stories

1. [x] As a cashier, I want the app to not show any OS menu bar, so that the screen stays focused on ringing up sales.
2. [x] As a cashier, I want a visible exit button, so that I can close the register without relying on window-manager controls.
3. [x] As a cashier, I want to be asked to confirm before exiting if I have unpaid items on the current sale, so that I don't lose a sale by clicking exit by accident.
4. [x] As a cashier, I want to exit immediately with no prompt if the current sale is empty, so that closing the app at the end of a shift is quick.

## Implementation Decisions

- **Menu**: `Menu.setApplicationMenu(null)` set unconditionally in the main process at startup — no per-platform branching; macOS isn't a target platform for this app.
- **IPC**: new `quit` channel added to `IpcChannels`, handled in main as `ipc.handle('quit', () => app.quit())`, exposed in preload following the exact same pattern as `abandonSale`.
- **UI**: single pill-shaped button, fixed at the bottom-right corner of the renderer viewport, styled with the semantic color tokens from the theming spec (`.scratch/theming/spec.md`) rather than hardcoded colors.
- **Confirmation**: a small in-page React modal (not Electron's native `dialog.showMessageBox`, which wouldn't pick up the app's theme), shown only when the current sale has at least one line. Confirming invokes the new `quit` IPC call; cancelling closes the modal with no side effects. No explicit `abandonSale` call is needed on confirm — the in-progress sale already lives only in main-process memory (`src/main/index.ts:19-21`) and quitting discards it exactly as `abandonSale` would.

## Testing Decisions

- Exit button and confirmation modal are renderer UI — cover with component-level tests verifying: the modal appears when the sale has lines and is skipped when it's empty; confirming invokes the `quit` call exactly once; cancelling invokes it zero times.
- Native menu suppression and the `quit` IPC handler are thin Electron wiring — not unit tested, consistent with this repo's existing choice (`.scratch/make-a-sale/spec.md`) to defer Electron main-process/IPC coverage to end-to-end tests.

## Out of Scope

- macOS-specific menu handling (app menu with Quit/Cmd+Q) — not a target platform for now.
- Any other exit paths beyond what Electron already provides by default (window close button, OS shortcuts).
- A settings/menu screen of any kind — the exit button is the only new UI control this spec adds.

## Comments

- Story 1 implemented: `Menu.setApplicationMenu(null)` called unconditionally in `app.whenReady()` (`src/main/index.ts:90`). No unit test added, per Testing Decisions (thin Electron wiring, deferred to e2e).
- Story 2 implemented: `quit` IPC channel added (`src/shared/ipc.ts`, `src/preload/index.ts`, `src/main/index.ts:71` — `ipc.handle('quit', () => app.quit())`, following the exact `abandonSale` pattern), and a fixed bottom-right pill `ExitButton` (`src/renderer/src/components/ExitButton.tsx`) wired into both screens of `App.tsx`. Clicking it quits unconditionally for now — the confirmation gate (stories 3–4) isn't wired in yet. Styled with `var(--color-danger)`/`var(--color-danger-text)` tokens per the theming spec, which aren't defined in `index.css` yet (theming spec is still `ready-for-agent`), so the button currently renders unstyled/transparent until that spec lands. No unit test added — no branching behavior yet to cover; component tests land with the confirmation modal in story 3, per Testing Decisions.
- Stories 3 and 4 implemented together, since the Implementation Decision couples them (the modal is skipped exactly when the sale is empty): `ExitButton` (`src/renderer/src/components/ExitButton.tsx`) now takes the current `sale` as a prop and only opens a confirmation dialog when `sale.lines.length > 0`; an empty sale quits immediately via the existing `quit` IPC call. The confirmation is a new `ExitConfirmDialog` component (`src/renderer/src/components/ExitConfirmDialog.tsx`), an in-page modal built from the existing `Card`/`Button` UI primitives (not Electron's native dialog, per the Implementation Decision) with the destructive action styled via the same `--color-danger` tokens as the exit button. `App.tsx` passes `sale` down at both call sites. Confirming/cancelling has no separate `abandonSale` call, per the spec's own reasoning — quitting already discards the in-memory sale.
  - Testing: added the renderer-side test infra the Testing Decisions called for but that didn't exist yet — `jsdom` and `@testing-library/react` as devDependencies, `src/renderer/**/*.test.tsx` added to `vitest.config.ts`'s `include`, and a `resolve.alias`/`@vitejs/plugin-react` there matching `vite.config.ts` so tests can import `@renderer`/`@domain` and render JSX. `ExitButton.test.tsx` covers exactly what the spec asked for: modal shown only when the sale has lines, confirming invokes `quit` once, cancelling invokes it zero times, plus the immediate-quit path for an empty sale (story 4).

## Further Notes

- Depends on `.scratch/theming/spec.md` for the button/modal's color tokens; can be built independently and restyled once theming lands.
- `CONTEXT.md` and `docs/adr/0001-electron-desktop-app-with-json-storage.md` are the authoritative vocabulary and architecture for this spec.
