// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Sale } from '@domain/types'
import { ExitButton } from '@renderer/components/ExitButton'

afterEach(() => {
  cleanup()
})

describe('ExitButton', () => {
  it('quits immediately with no prompt when the current sale is empty', () => {
    const sut = new ExitButtonSut(emptySale())

    sut.clickExit()

    expect(sut.hasQuit()).toBe(true)
    expect(sut.isShowingConfirmation()).toBe(false)
  })

  it('shows a confirmation dialog instead of quitting when the sale has lines', () => {
    const sut = new ExitButtonSut(saleWithLines())

    sut.clickExit()

    expect(sut.isShowingConfirmation()).toBe(true)
    expect(sut.hasQuit()).toBe(false)
  })

  it('quits when the dialog is confirmed', () => {
    const sut = new ExitButtonSut(saleWithLines())

    sut.clickExit()
    sut.confirmExit()

    expect(sut.hasQuit()).toBe(true)
  })

  it('does not quit and closes the dialog when cancelled', () => {
    const sut = new ExitButtonSut(saleWithLines())

    sut.clickExit()
    sut.cancelExit()

    expect(sut.hasQuit()).toBe(false)
    expect(sut.isShowingConfirmation()).toBe(false)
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

  cancelExit(): void {
    fireEvent.click(screen.getByText('Cancel'))
  }

  hasQuit(): boolean {
    return (window.pos.quit as ReturnType<typeof vi.fn>).mock.calls.length > 0
  }

  isShowingConfirmation(): boolean {
    return screen.queryByText(/exit without finishing/i) !== null
  }
}

const mug = { id: 'mug-01', name: 'Mug', price: 8 }

function saleWithLines(): Sale {
  return { cashier: 'Alex', lines: [{ item: mug, quantity: 1 }], completedAt: null }
}

function emptySale(): Sale {
  return { cashier: 'Alex', lines: [], completedAt: null }
}
