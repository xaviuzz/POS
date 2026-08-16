---
name: react-test-sut
description: Use whenever writing or editing a React component test (a *.test.tsx file that renders with @testing-library/react). Enforces extracting the Subject Under Test into a dedicated Sut class so `it` blocks read as pseudocode, with no rendering, mocking, or DOM-query detail inline.
---

Structures React component tests so every `it` block reads as pseudocode: a sequence of intention-revealing calls, with zero rendering, mocking, or DOM-query detail visible.

## Rule

For every React component test file:

1. **Extract a `<Component>Sut` class.** Its constructor takes the props/setup data and does the `render(...)` call plus any mock wiring (e.g. `window.pos = { quit: vi.fn() }`). It exposes methods for every interaction (e.g. `clickExit()`, `confirmExit()`) and every query (e.g. `hasQuit()`, `isShowingConfirmation()`).
2. **No raw testing-library calls inside `it` blocks.** No `render`, `fireEvent`, `getByText`, `queryByText`, `screen`, or mock assertions directly in a test body — only calls to the SUT's methods and `expect(...)` against its query methods.
3. **File order:** `describe`/`it` block first, then the `<Component>Sut` class, then plain helper functions (test data builders) at the bottom. Function/class hoisting makes this valid — the file should read top-down as: what the component does, then how it's driven, then the raw fixtures.

## Example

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
