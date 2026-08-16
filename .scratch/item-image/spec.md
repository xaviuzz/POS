# Item image plugin

Status: done

## Problem Statement

Item cards in `ItemGrid` currently show only a name and price — no visual. A shop owner has no way to make items easier to recognize at a glance during a sale, and no way to add that without a developer touching core rendering code.

## Solution

The first plugin built on the plugin architecture (`docs/adr/0003-plugin-architecture.md`): a self-contained `plugins/item-image/` module that maps each Item's `id` to a bundled image, decorating a fixed slot on its card, and falling back to a default image when no specific mapping exists.

## User Stories

1. [x] As a shop owner, I want items with a catalog image to show that image on their card, so items are easier to recognize at a glance while ringing up a sale.
2. [x] As a shop owner, I want items without a specific image to still show a default image rather than a blank or broken card, so the catalog always looks finished even before I've photographed every item.
3. [x] As a shop owner, I want to add or change item images by dropping a file into a folder and editing a JSON mapping, so I don't need a developer or a rebuild to update the catalog's visuals.
4. [x] As a shop owner, I want the register to still open normally even if an image file is missing or the mapping file has a mistake, so a bad edit doesn't stop the register from working during a shift.
5. [x] As a developer, I want this plugin built entirely through the app's published plugin API (no direct edits to core rendering code beyond adding the fixed card slot itself), so it proves out the plugin architecture for future plugins.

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

## Comments

- Implemented the full resolve/render pipeline, which covers stories 1–5 together since they share one lookup-with-fallback function and one static-registry wiring pass (same reasoning as `.scratch/theming/spec.md`'s stories 1–4):
  - Plugin architecture scaffolding (ADR-0003, first plugin to exercise it): `PluginMainModule`/`PluginRendererModule` contract in [src/shared/plugin.ts](../../src/shared/plugin.ts); `getEnabledPlugins`/`getPluginData` channels in [src/shared/ipc.ts](../../src/shared/ipc.ts), wired in [src/main/index.ts](../../src/main/index.ts) and [src/preload/index.ts](../../src/preload/index.ts) — no unit test, thin Electron wiring, deferred to e2e per Testing Decisions; plugin-enable reading in [src/persistence/pluginsRepository.ts](../../src/persistence/pluginsRepository.ts), same reasoning; static registries (one import line per process) in [src/main/plugins/registry.ts](../../src/main/plugins/registry.ts) and [src/renderer/src/plugins/registry.ts](../../src/renderer/src/plugins/registry.ts).
  - `item-image` plugin: resolution logic (catalog lookup → per-item fallback to `default`; if `catalog.json` itself is missing or malformed there's no `default` entry to read either, so resolution lands on `''` for that item — the card simply renders without an image rather than crashing, per story 4) in [plugins/item-image/main.ts](../../plugins/item-image/main.ts), unit tested in `main.test.ts` per the Testing Decisions (known id, unknown id, missing image file, malformed catalog.json, missing catalog.json); card rendering in [plugins/item-image/ItemImage.tsx](../../plugins/item-image/ItemImage.tsx) + [plugins/item-image/renderer.tsx](../../plugins/item-image/renderer.tsx) — no unit test, thin UI glue.
  - Data + assets: [plugins/item-image/catalog.json](../../plugins/item-image/catalog.json) (`default` → `food.png`, plus `sandwich-turkey`/`tea-green`), images moved from `.scratch/item-image/images/` into `plugins/item-image/images/`; `data/plugins.config.json` enables `item-image`; `plugins/**` added to `electron-builder.yml`'s `extraResources` (source `.ts`/`.tsx` excluded via filter — plugin code is bundled into the main/renderer JS output, only `catalog.json`/`images/` need shipping as editable runtime resources).
  - Card slot: `ItemGrid`'s `Card` gains `ItemCardImageSlot` ([src/renderer/src/components/ItemCardImageSlot.tsx](../../src/renderer/src/components/ItemCardImageSlot.tsx)), which picks the one enabled renderer module targeting the slot (only one expected active at a time, per Out of Scope) and renders it; bulk-fetched once per catalog load via [src/renderer/src/lib/plugins.ts](../../src/renderer/src/lib/plugins.ts), called from [src/renderer/src/App.tsx](../../src/renderer/src/App.tsx).
  - `tsconfig.json`/`tsconfig.node.json`/`vitest.config.ts` extended to include `plugins/**` (split by `.tsx` vs `.ts` across the two tsconfigs, since main has no `jsx` flag and the renderer tsconfig has no Node-only settings).
  - Verified by hand: built and launched the packaged Electron shell — Green Tea and Turkey Sandwich show their specific catalog images, every other item shows the `food.png` default, confirming stories 1 and 2 together.
