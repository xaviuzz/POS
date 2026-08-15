import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { readCatalog } from './catalogRepository'

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'pos-catalog-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('readCatalog', () => {
  it('parses a fixture catalog.json into typed Items', async () => {
    const filePath = join(dir, 'catalog.json')
    await writeFile(
      filePath,
      JSON.stringify({
        items: [
          { id: 'mug-01', name: 'Mug', price: 8 },
          { id: 'sticker-01', name: 'Sticker', price: 2 }
        ]
      })
    )

    const items = await readCatalog(filePath)

    expect(items).toEqual([
      { id: 'mug-01', name: 'Mug', price: 8 },
      { id: 'sticker-01', name: 'Sticker', price: 2 }
    ])
  })
})
