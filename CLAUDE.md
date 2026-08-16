## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### React component tests

Every React component test extracts a `<Component>Sut` class so `it` blocks read as pseudocode. See `.claude/skills/react-test-sut/SKILL.md`.

## Coding style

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
