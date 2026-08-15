import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import type { Item } from '../domain/types'

interface CatalogData {
  items: Item[]
}

/**
 * Read-only: the catalog is pre-existing data this app never writes.
 * Uses `Low` + `JSONFile` directly rather than `JSONFilePreset`, which
 * silently swaps in an in-memory adapter whenever `NODE_ENV === 'test'` —
 * these repositories are tested against real temp files, not that preset.
 */
export async function readCatalog(filePath: string): Promise<Item[]> {
  const db = new Low<CatalogData>(new JSONFile(filePath), { items: [] })
  await db.read()
  return db.data.items
}
