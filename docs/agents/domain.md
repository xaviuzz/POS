# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`CONTEXT.md`** at the repo root, or
- **`CONTEXT-MAP.md`** at the repo root if it exists — it points at one `CONTEXT.md` per context. Read each one relevant to the topic.
- **`docs/adr/`** — read ADRs that touch the area you're about to work in. In multi-context repos, also check `src/<context>/docs/adr/` for context-scoped decisions.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

## File structure

Single-context repo (most repos):

```
/
├── CONTEXT.md
├── docs/adr/
│   ├── 0001-event-sourced-orders.md
│   └── 0002-postgres-for-write-model.md
└── src/
```

Multi-context repo (presence of `CONTEXT-MAP.md` at the root):

```
/
├── CONTEXT-MAP.md
├── docs/adr/                          ← system-wide decisions
└── src/
    ├── ordering/
    │   ├── CONTEXT.md
    │   └── docs/adr/                  ← context-specific decisions
    └── billing/
        ├── CONTEXT.md
        └── docs/adr/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `CONTEXT.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal — either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders) — but worth reopening because…_

## Resolving a conflict: supersede, don't rewrite

When the user confirms a flagged conflict should actually be resolved (the old decision reversed, not just extended), write a **new** numbered ADR that supersedes the old one — don't edit the old ADR's decision in place. Add a short blockquote notice at the top of the superseded ADR pointing to the new one, naming exactly which parts are superseded (a reversal is often partial — e.g. the mechanism changes but the extension points chosen stay valid):

> _**Superseded in part by ADR-0004**: the static-registry mechanism and restart-only activation below no longer hold once plugins are authored externally. The extension-point design (fixed card slot, typed data bridge) is unchanged and still governs._

This preserves the historical reasoning trail — why the original decision was made, under what constraints — instead of erasing it, while making the current state immediately discoverable from the old ADR. Precedent: `docs/adr/0004-external-plugin-loading.md` superseding `docs/adr/0003-plugin-architecture.md`.
