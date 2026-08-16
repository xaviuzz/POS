import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import type { Item } from '../domain/types'

interface CatalogData {
  items: Item[]
}

export async function readCatalog(filePath: string): Promise<Item[]> {
  const db = new Low<CatalogData>(new JSONFile(filePath), { items: [] })
  await db.read()
  return db.data.items
}
