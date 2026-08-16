# Select items and make a sale

Status: ready-for-agent

## Problem Statement

A shop running a single retail register has no software support for ringing up a purchase. There is no way to select Items, build up a running total, and record that cash was received — every sale currently happens with no record at all.

## Solution

A single-register Electron desktop app where a cashier selects Items from a pre-existing catalog, builds up a Sale as Lines with quantities, and completes it by confirming cash payment. The completed Sale is timestamped, recorded, and rendered as a Receipt. The cashier can abandon an in-progress Sale at any point before payment, resetting the register with no trace left behind.

## User Stories

1. As a cashier, I want to see the Item catalog on screen, so that I can find what the customer is buying.
2. As a cashier, I want to select an Item to add it to the current Sale, so that I can start building up the purchase.
3. As a cashier, I want selecting an Item that's already on the Sale to increase its quantity, so that I don't get duplicate Lines for the same Item.
4. As a cashier, I want to see the running list of Lines on the current Sale, so that I can confirm what's been added.
5. As a cashier, I want to see the Sale's Total update as I add Items, so that I always know how much to charge.
6. As a cashier, I want to add a zero-price Item to a Sale, so that I can record free/promotional items without the system rejecting them.
7. As a cashier, I want to be prevented from taking payment on a Sale with no Lines, so that an empty Sale can never be recorded as a completed transaction.
8. As a cashier, I want to mark the Sale as paid in cash once I've collected the money, so that the transaction is completed and recorded.
9. As a cashier, I want the completed Sale to be timestamped, so that the Receipt shows when the purchase happened.
10. As a cashier, I want to see a Receipt after payment showing the Lines, Total, timestamp, and Cashier, so that I can show or hand this to the customer.
11. As a cashier, I want the Receipt to show a fixed Cashier name, so that the receipt looks complete even though there's no login system yet.
12. As a cashier, I want only one Sale to be in progress at a time, so that I can't accidentally start a second Sale while one is unfinished.
13. As a cashier, I want to abandon the current Sale before payment, so that I can start over if I rang up the wrong items.
14. As a cashier, I want an abandoned Sale to leave no trace, so that the sales record only contains real completed transactions.
15. As a cashier, I want the Item catalog to load from existing data, so that I don't have to set up products myself before I can start selling.
16. As a shop owner, I want every completed Sale saved to a persistent record, so that the day's sales aren't lost when the app closes.

## Implementation Decisions

- **Two seams, split by concern** (per project agreement — persistence and business rules are tested independently):
  - **Sale domain module** — pure functions/types operating on an in-memory `Sale` value (Lines, Total, Cashier, timestamp once completed). No file I/O, no Electron. Owns the invariants: adding an Item creates a new Line or bumps an existing one's quantity; a Line's price may be zero; a Sale cannot be completed with zero Lines; completing a Sale timestamps it.
  - **Persistence repositories** — two lowdb-backed modules: a read-only Catalog repository (reads `catalog.json`) and an append-only Sales repository (appends a completed `Sale` to `sales.json`). No querying beyond "read all" / "append one."
- **Orchestration** lives in the Electron main process: it holds the single in-progress `Sale` in memory (not persisted until paid), owns the fixed Cashier constant, and wires the typed IPC channels (`@electron-toolkit/typed-ipc` over a `contextIsolation` preload bridge) that the renderer calls: `getCatalog`, `getCurrentSale`, `addItem`, `payWithCash`, `abandonSale`. The `addItem` handler looks up the item's price and name in the freshly-read catalog rather than trusting them from the renderer, which only ever sends an item id.
- **Concurrent payment/add race**: `payWithCash` snapshots the `Sale` reference it's paying before the async `appendSale` write, then only resets `currentSale` to a fresh one if that reference is still current afterward — if an item was added while the write was in flight, that addition is kept instead of silently discarded.
- **Renderer**: React + TypeScript + Tailwind + shadcn/ui, plain React state (no state library) — an Item grid, the running Sale's Lines and Total, a Pay button, and an Abandon button. Calls only the typed preload API; never touches the filesystem or Node directly.
- **Module format**: whole app builds as ESM (`"type": "module"` in `package.json`) because `lowdb` is ESM-only.
- **Tooling**: `vite-plugin-electron` wires Vite into the Electron main/preload/renderer build; `electron-builder` handles packaging.
- **Payment**: cash-only. `payWithCash` simply marks the Sale complete and timestamps it — no amount-tendered or change-due is tracked.
- **Cashier**: a fixed constant string shown on the Receipt, not tied to any login or identity system.
- **Receipt**: rendered directly from the completed Sale's own data (Lines, Total, timestamp, Cashier) in the renderer — not a separately persisted record.
- **Abandon**: resets the in-memory current Sale to empty; nothing is written to `sales.json`.

## Testing Decisions

- Good tests here exercise external behavior only — inputs to the Sale domain module and the repositories' public functions, not their internals.
- **Sale domain module**: pure Vitest unit tests, no mocking needed (no I/O to mock). Cover: adding a new Item creates a Line with quantity 1; re-adding the same Item bumps quantity instead of duplicating the Line; Total is the straight sum of Lines including zero-price ones; completing payment on a Sale with zero Lines is rejected; completing payment on a Sale with ≥1 Line succeeds and stamps a timestamp.
- **Persistence repositories**: Vitest tests against a real temporary lowdb JSON file in a temp directory — not mocked. Repositories use `Low` + `JSONFile` directly rather than `JSONFilePreset`, which silently swaps in an in-memory adapter whenever `NODE_ENV === 'test'` and would bypass this real-file testing approach entirely. Catalog repository: reads and parses a fixture `catalog.json` into typed Items. Sales repository: appending a Sale results in the file containing it, and appending a second Sale leaves the first one intact (append-only, no overwrite).
- **Out of scope for this spec's tests**: the Electron main-process IPC wiring and the React UI are not unit tested here — end-to-end coverage via Playwright's Electron support is deferred until there's a UI to drive.
- **Prior art**: none — this is the first feature in the repo. These tests establish the pattern (plain-TS domain tests, real-temp-file persistence tests) for specs that follow.

## Out of Scope

- Card or split payments; amount-tendered/change-due calculation
- Editing or removing individual Lines once added (add-only for this version)
- Catalog management — creating or pricing Items; the catalog is pre-existing and read-only
- Tax or discounts
- Real Cashier identity or login
- Persisting or auditing abandoned Sales
- Multi-register or multi-location support
- Electron IPC/UI integration tests and Playwright E2E (deferred until a UI exists to drive)

## Further Notes

- `CONTEXT.md` and `docs/adr/0001-electron-desktop-app-with-json-storage.md` (both already in the repo) are the authoritative vocabulary and architecture for this spec — this spec doesn't restate or re-decide anything already settled there.
- Exact directory layout under `src/` and package-manager choice are left to implementation; neither was decided at ADR level.
