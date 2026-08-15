# Themable UI via an external JSON palette (Flexoki default)

Status: ready-for-agent

## Problem Statement

All UI color currently comes from hardcoded Tailwind utility classes (`bg-slate-100`, `text-red-600`, etc.) scattered across components. There's no way for a store deployment to apply its own brand colors without editing and rebuilding source code, and no semantic naming for what each color means in the UI.

## Solution

Introduce a small set of semantic color tokens expressed as CSS custom properties, sourced from an external, editable JSON file shipped alongside the app (following the existing `catalog.json` convention) rather than Tailwind's config/`dark:`-variant theming system. Ship a curated default palette derived from [Flexoki](https://github.com/kepano/flexoki).

## User Stories

1. As a shop owner, I want to recolor the app to match my store's branding, so that the register looks like it belongs to my business.
2. As a shop owner, I want to change branding by editing a plain file, so that I don't need a developer or a rebuild to reskin the app.
3. As a shop owner, I want to override just the colors I care about (e.g. only the accent color), so that small branding tweaks don't require redefining every color.
4. As a shop owner, I want the app to still open normally even if I make a mistake editing the theme file, so that a typo doesn't stop the register from working during a shift.
5. As a developer, I want components to reference named color roles instead of hardcoded palette values, so that the UI's color meaning is clear and consistent.

## Implementation Decisions

- **Tokens**: 9 semantic CSS custom properties — `--color-background`, `--color-surface`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-accent`, `--color-accent-text`, `--color-danger`, `--color-danger-text`. Defined on `:root`, consumed by components via plain CSS or Tailwind's arbitrary-value syntax (`bg-[var(--color-background)]`) — no `tailwind.config` theme, no `dark:` variants. Extend this set only when a real screen needs a role it doesn't cover.
- **File layout**, mirroring `catalog.json`'s existing `extraResources` convention:
  ```
  data/
    theme-config.json      { "active": "flexoki" }
    themes/
      flexoki.json          <- shipped default
  ```
  Packaged the same way as `catalog.json` (`extraResources`), so `resourcesPath` holds the live copy at runtime; editing it in place re-brands an installed app with no rebuild.
- **Loading**: the main process reads `theme-config.json` to find the active theme's filename, reads that file from `themes/`, merges its keys over an in-code Flexoki-default object (so any missing/unset key falls back rather than rendering blank), and ships the merged result to the renderer over a new `getTheme` IPC channel (same pattern as `getCatalog`). A bootstrap step in the renderer applies each resulting key as a `--color-*` custom property on `document.documentElement` before the app renders.
- **Fallback behavior**: if `theme-config.json` is missing or malformed, the theme file it points to is missing, or that file's JSON fails to parse, log a warning in the main process and fall back entirely to the in-code Flexoki defaults — the app must still start.
- **Default palette** (`data/themes/flexoki.json`), curated from Flexoki — not its full 13-step/8-hue scale:
  - `background`: `#FFFCF0` (Paper)
  - `text`: `#100F0F` (Black)
  - `accent`: `#205EA6` (Blue-600) / `accentText`: `#FFFCF0`
  - `danger`: `#AF3029` (Red-600) / `dangerText`: `#FFFCF0`
  - `surface`, `border`, `textMuted`: drawn from Flexoki's base gray scale (exact steps chosen during implementation)
- **Scope**: light palette only — no dark-mode/`prefers-color-scheme` support and no in-app theme-switcher UI in this pass.

## Testing Decisions

- Theme-merging logic (active theme's partial JSON layered over Flexoki defaults, with fallback on missing/malformed input) is pure data transformation — cover with Vitest unit tests: full override, partial override, missing theme file, malformed JSON, and missing/malformed `theme-config.json` all resolve to a complete, valid token set.
- The `getTheme` IPC wiring and the renderer's CSS-variable bootstrap are thin integration glue — not unit tested, consistent with this repo's existing choice (`.scratch/make-a-sale/spec.md`) to defer Electron main-process/IPC and UI-rendering coverage to end-to-end tests.

## Out of Scope

- Dark mode / `prefers-color-scheme` support.
- In-app theme-switcher UI or any settings screen.
- The full Flexoki palette (13-step scale, all 8 accent hues) — only the curated subset needed for the 9 tokens.
- Retrofitting every existing component's hardcoded Tailwind color classes onto the new tokens (separate follow-up work once the tokens exist).

## Further Notes

- `docs/adr/0001-electron-desktop-app-with-json-storage.md` already establishes the `extraResources`/per-user-data split this spec follows for `theme-config.json`/`themes/`.
- The exit button and its confirmation modal (`.scratch/exit-button/spec.md`) are the first consumers of these tokens.
