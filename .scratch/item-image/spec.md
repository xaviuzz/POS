# Item image plugin

Status: not started

## Problem Statement

Item cards in `ItemGrid` currently show only a name and price — no visual. A shop owner has no way to make items easier to recognize at a glance during a sale, and no way to add that without a developer touching core rendering code.

## Solution

The first plugin built on the plugin architecture (`docs/adr/0003-plugin-architecture.md`): a self-contained `plugins/item-image/` module that maps each Item's `id` to a bundled image, decorating a fixed slot on its card, and falling back to a default image when no specific mapping exists.

## User Stories

1. [ ] As a shop owner, I want items with a catalog image to show that image on their card, so items are easier to recognize at a glance while ringing up a sale.
2. [ ] As a shop owner, I want items without a specific image to still show a default image rather than a blank or broken card, so the catalog always looks finished even before I've photographed every item.
3. [ ] As a shop owner, I want to add or change item images by dropping a file into a folder and editing a JSON mapping, so I don't need a developer or a rebuild to update the catalog's visuals.
4. [ ] As a shop owner, I want the register to still open normally even if an image file is missing or the mapping file has a mistake, so a bad edit doesn't stop the register from working during a shift.
5. [ ] As a developer, I want this plugin built entirely through the app's published plugin API (no direct edits to core rendering code beyond adding the fixed card slot itself), so it proves out the plugin architecture for future plugins.

## Implementation Decisions

- **Plugin id**: `item-image`. Folder `plugins/item-image/`:
  ```
  plugins/item-image/
    main.ts        <- resolves Item.id -> base64 data URI
    renderer.tsx    <- registers the card decorator component
    catalog.json     { "default": "placeholder.png", "<item-id>": "<filename>" }
    images/
      placeholder.png
      <filename>...
  ```
- **Catalog matching key**: `Item.id` (the only identifier on `Item` — no `sku` field exists in this codebase, per `CONTEXT.md`'s Item definition).
- **Default fallback**: reserved `"default"` key in `catalog.json`, not a separate config field — keeps the whole concern (mapping + fallback) in one file.
- **Config entry**: `data/plugins.config.json` gains `{ "item-image": { "enabled": true, "options": {} } }` — `options` reserved, unused in v1.
- **`main.ts` resolution**: given an `id`, looks it up in `catalog.json`, reads the matching file under `images/`, returns it as a base64 data URI; any miss (unknown id, missing file, malformed `catalog.json`) resolves to the `default` entry's image instead of throwing, per the ADR's silent-fallback rule.
- **`renderer.tsx`**: registers `(item: Item) => ReactNode` against the plugin's typed `PluginRendererModule` contract; reads the item's entry out of the bulk `getPluginData('item-image', itemIds)` result already fetched when the catalog loads (no per-card IPC call).
- **Card slot**: `ItemGrid`'s `Card` gains one fixed image area (top of the card, above name/price), rendered only when `item-image` (or any future plugin targeting that same slot) is enabled per `getEnabledPlugins()`.
- **Sample images** (dropped in `.scratch/item-image/images/`, to be moved into `plugins/item-image/images/` when the plugin is built): `sandwich.png` → `sandwich-turkey`, `tea.png` → `tea-green`, `food.png` → `default` (the fallback for every other catalog item — `coffee-drip`, `coffee-latte`, `pastry-croissant`, `pastry-muffin`, `water-bottle`, `mug-branded`, `sticker-logo`, `sample-cookie`).

## Testing Decisions

- `main.ts`'s resolution logic (catalog lookup, fallback to `default` on missing id / missing file / malformed JSON) is pure data transformation — cover with Vitest unit tests, matching the precedent set by `themeRepository.test.ts` (`.scratch/theming/spec.md`): known id, unknown id, missing image file, malformed `catalog.json`.
- The IPC wiring (`getPluginData`, `getEnabledPlugins`) and `renderer.tsx`'s rendering into the card slot are thin Electron/UI glue — not unit tested, deferred to e2e, consistent with this repo's existing choice (`.scratch/make-a-sale/spec.md`).

## Out of Scope

- Multiple images or a gallery per item — one image per item, one default.
- Any in-app UI for uploading or managing images — still a hand-edited `catalog.json` plus dropping a file into `images/`.
- Two plugins targeting the same card slot at once — no conflict-resolution rule defined yet; only one image-slot plugin is expected to be enabled at a time.
- Anything from the plugin architecture ADR's own out-of-scope list (business-logic hooks, runtime plugin discovery, hot-toggle activation) — those are architecture-level, not specific to this plugin.

## Further Notes

- General mechanism (registries, typed data bridge, config file, activation) lives in `docs/adr/0003-plugin-architecture.md` — this spec only covers what's specific to `item-image`.
- `data/theme-config.json` (`.scratch/theming/spec.md`) is the direct precedent for `data/plugins.config.json`'s location and load-once-at-startup/fallback-on-failure behavior.
- Touches core app code in exactly two places beyond the plugin's own folder: the fixed image slot added to `ItemGrid`'s `Card`, and the `getEnabledPlugins()`/`getPluginData()` IPC channels + the shared `PluginMainModule`/`PluginRendererModule` typed contract in `src/shared/`.
