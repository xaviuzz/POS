import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Sale } from '../domain/types'
import { appendSale, readSales } from './salesRepository'

let dir: string
let filePath: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'pos-sales-'))
  filePath = join(dir, 'sales.json')
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

const mug = { id: 'mug-01', name: 'Mug', price: 8 }

function completedSale(cashier: string, completedAt: string): Sale {
  return {
    cashier,
    lines: [{ item: mug, quantity: 1 }],
    completedAt: new Date(completedAt)
  }
}

describe('appendSale / readSales', () => {
  it('results in the file containing the appended Sale', async () => {
    const sale = completedSale('Sam', '2026-01-01T10:00:00.000Z')

    await appendSale(filePath, sale)

    expect(await readSales(filePath)).toEqual([sale])
  })

  it('leaves the first Sale intact when a second is appended (append-only, no overwrite)', async () => {
    const first = completedSale('Sam', '2026-01-01T10:00:00.000Z')
    const second = completedSale('Alex', '2026-01-01T11:30:00.000Z')

    await appendSale(filePath, first)
    await appendSale(filePath, second)

    expect(await readSales(filePath)).toEqual([first, second])
  })
})
