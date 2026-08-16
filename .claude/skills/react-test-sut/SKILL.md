---
name: react-test-sut
description: Use whenever writing or editing any Vitest test file in this repo (*.test.ts or *.test.tsx) — React component tests and plain unit tests alike. Enforces extracting the Subject Under Test into a dedicated Sut class so `it` blocks read as pseudocode, with no rendering, mocking, filesystem/IO, or other setup detail inline.
---

Structures test files so every `it` block reads as pseudocode: a sequence of intention-revealing calls, with zero rendering, mocking, DOM-query, or filesystem/IO detail visible. Applies to any test file in this repo, not just React component tests — a plain Vitest unit test over a Node module benefits the same way.

## Rule

For every test file:

1. **Extract a `<Subject>Sut` class.** Its constructor (or an async `static create()` factory, when setup is async — e.g. `mkdtemp`) takes the input/setup data and does the plumbing needed to exercise the subject: a component test's `render(...)` call plus mock wiring (e.g. `window.pos = { quit: vi.fn() }`); a plain unit test's temp-dir/fixture setup. It exposes methods for every interaction/input (e.g. `clickExit()`, `withCatalog(...)`) and every query/output (e.g. `hasQuit()`, `resolve(...)`).
2. **No raw plumbing calls inside `it` blocks.** No `render`, `fireEvent`, `getByText`, `queryByText`, `screen`, mock assertions, `readFile`/`writeFile`, or other setup/IO calls directly in a test body — only calls to the SUT's methods and `expect(...)` against its query methods or return values.
3. **File order:** `describe`/`it` block first, then the `<Subject>Sut` class, then plain helper functions (test data builders) at the bottom, if any are still needed outside the class. Function/class hoisting makes this valid — the file should read top-down as: what the subject does, then how it's driven, then the raw fixtures.

## Example: React component test

See [ExitButton.test.tsx](../../../src/renderer/src/components/ExitButton.test.tsx):

```tsx
describe('ExitButton', () => {
  it('quits when the dialog is confirmed', () => {
    const sut = new ExitButtonSut(saleWithLines())

    sut.clickExit()
    sut.confirmExit()

    expect(sut.hasQuit()).toBe(true)
  })
})

class ExitButtonSut {
  constructor(sale: Sale) {
    window.pos = { quit: vi.fn() } as unknown as Window['pos']
    render(<ExitButton sale={sale} />)
  }

  clickExit(): void {
    fireEvent.click(screen.getByText('Exit'))
  }

  confirmExit(): void {
    fireEvent.click(screen.getByText('Exit anyway'))
  }

  hasQuit(): boolean {
    return (window.pos.quit as ReturnType<typeof vi.fn>).mock.calls.length > 0
  }
}

function saleWithLines(): Sale {
  return { cashier: 'Alex', lines: [{ item: mug, quantity: 1 }], completedAt: null }
}
```

## Example: plain unit test (non-React)

See [plugins/item-image/main.test.ts](../../../plugins/item-image/main.test.ts) — same shape, but the constructor is an async factory because setup (`mkdtemp`) is async, and the "interactions" are filesystem fixture writes instead of DOM events:

```ts
describe('resolveItemImages', () => {
  let sut: ItemImageResolverSut

  afterEach(() => sut.cleanup())

  it('resolves a known id to its mapped image', async () => {
    sut = await ItemImageResolverSut.create()
    await sut.withCatalog({ default: 'default.png', 'tea-green': 'tea.png' })
    await sut.withImage('tea.png', 'tea-bytes')

    const images = await sut.resolve(['tea-green'])

    expect(images).toEqual({ 'tea-green': sut.dataUriFor('tea-bytes') })
  })
})

class ItemImageResolverSut {
  private constructor(
    private readonly dir: string,
    private readonly catalogPath: string,
    private readonly imagesDir: string
  ) {}

  static async create(): Promise<ItemImageResolverSut> {
    const dir = await mkdtemp(join(tmpdir(), 'pos-item-image-'))
    const catalogPath = join(dir, 'catalog.json')
    const imagesDir = join(dir, 'images')
    await mkdir(imagesDir)
    return new ItemImageResolverSut(dir, catalogPath, imagesDir)
  }

  async withCatalog(catalog: Record<string, string>): Promise<void> {
    await writeFile(this.catalogPath, JSON.stringify(catalog))
  }

  async withImage(filename: string, contents: string): Promise<void> {
    await writeFile(join(this.imagesDir, filename), contents)
  }

  resolve(itemIds: string[]): Promise<Record<string, string>> {
    return resolveItemImages(this.catalogPath, this.imagesDir, itemIds)
  }

  dataUriFor(contents: string, mimeType = 'image/png'): string {
    return `data:${mimeType};base64,${Buffer.from(contents).toString('base64')}`
  }

  async cleanup(): Promise<void> {
    await rm(this.dir, { recursive: true, force: true })
  }
}
```
