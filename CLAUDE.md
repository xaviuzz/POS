## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Test structure

Every test file — React component tests and plain Vitest unit tests alike — extracts a `<Subject>Sut` class so `it` blocks read as pseudocode. See `.claude/skills/react-test-sut/SKILL.md`.

### Running the app

`npm run dev` can fail to launch the actual Electron window in some agent sandboxes, and any main-process code that restarts the app must guard against dev mode. See `docs/agents/running-the-app.md` for causes, workarounds, and a CDP-scripting technique for manual verification, before concluding the app itself is broken.

## Coding style

### No comments — put semantic info in code or the spec

Don't write code comments, including JSDoc-style `/** */` summaries. Convey information through naming/structure instead. If it's design rationale or a "why" that code can't carry, put it in the corresponding `.scratch/<feature-slug>/spec.md`'s Implementation Decisions/Comments section (create the spec if none exists) — not inline.

### One component per file (hard rule)

Every React component — including small ones extracted for fine-grained componentization, like a dialog's action-button row — gets its own file, named after the component. Never define a second component inline in another component's file.

### Guard clauses

Prefer early-return guard clauses over if/else branching.

```ts
// Prefer
function handleClick() {
  if (!sale || !hasItems(sale)) {
    window.pos.quit()
    return
  }
  setConfirming(true)
}

// Avoid
function handleClick() {
  if (sale && hasItems(sale)) {
    setConfirming(true)
  } else {
    window.pos.quit()
  }
}
```

### Law of Demeter for domain objects

Don't reach into a domain object's internal structure from outside its module (e.g. `sale.lines.length` in a component). Expose the behavior as a function on the domain object's own module instead (e.g. `hasItems(sale)` in `src/domain/sale.ts`), and call that.

## Working with Xavi

When Xavi flags one specific line or decision with a short, pointed question ("why is this needed?", "are we limited to X?") rather than a general review request, treat it as a prompt to re-justify or reconsider that exact decision — not just explain it. If the justification is weak (e.g. duplicating something already available elsewhere, or handling a case that can't actually occur), simplify or fix rather than defending the original choice.
