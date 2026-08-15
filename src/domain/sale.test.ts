import { describe, expect, it } from 'vitest'
import { addItem, createSale, payWithCash, total } from './sale'
import type { Item } from './types'

const mug: Item = { id: 'mug-01', name: 'Mug', price: 8 }
const sticker: Item = { id: 'sticker-01', name: 'Sticker', price: 2 }
const freeSample: Item = { id: 'sample-01', name: 'Free Sample', price: 0 }

describe('createSale', () => {
  it('starts with no lines', () => {
    const sale = createSale('Alex')
    expect(sale.lines).toEqual([])
    expect(sale.completedAt).toBeNull()
  })
})

describe('addItem', () => {
  it('creates a new Line with quantity 1 for a new Item', () => {
    const sale = createSale('Alex')

    const updated = addItem(sale, mug)

    expect(updated.lines).toEqual([{ item: mug, quantity: 1 }])
  })

  it('bumps the quantity instead of duplicating the Line when the Item is already on the Sale', () => {
    const sale = addItem(addItem(createSale('Alex'), mug), mug)

    expect(sale.lines).toEqual([{ item: mug, quantity: 2 }])
  })

  it('keeps distinct Items as separate Lines', () => {
    const sale = addItem(addItem(createSale('Alex'), mug), sticker)

    expect(sale.lines).toEqual([
      { item: mug, quantity: 1 },
      { item: sticker, quantity: 1 }
    ])
  })

  it('does not mutate the Sale passed in', () => {
    const sale = createSale('Alex')

    addItem(sale, mug)

    expect(sale.lines).toEqual([])
  })
})

describe('total', () => {
  it('sums price times quantity across every Line', () => {
    const sale = addItem(addItem(createSale('Alex'), mug), sticker)

    expect(total(sale)).toBe(10)
  })

  it('sums quantities bumped onto an existing Line', () => {
    const sale = addItem(addItem(createSale('Alex'), mug), mug)

    expect(total(sale)).toBe(16)
  })

  it('includes zero-price Items in the sum without rejecting them', () => {
    const sale = addItem(addItem(createSale('Alex'), mug), freeSample)

    expect(total(sale)).toBe(8)
  })

  it('is zero for a Sale with no Lines', () => {
    expect(total(createSale('Alex'))).toBe(0)
  })
})

describe('payWithCash', () => {
  it('rejects a Sale with zero Lines', () => {
    const result = payWithCash(createSale('Alex'))

    expect(result.ok).toBe(false)
  })

  it('does not modify the Sale when rejected', () => {
    const sale = createSale('Alex')

    payWithCash(sale)

    expect(sale.completedAt).toBeNull()
  })

  it('succeeds for a Sale with at least one Line and stamps a timestamp', () => {
    const sale = addItem(createSale('Alex'), mug)
    const now = new Date('2026-01-15T12:00:00Z')

    const result = payWithCash(sale, now)

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.sale.completedAt).toEqual(now)
      expect(result.sale.lines).toEqual(sale.lines)
    }
  })
})
