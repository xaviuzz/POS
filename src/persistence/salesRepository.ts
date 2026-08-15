import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import type { Sale } from '../domain/types'

interface SalesData {
  sales: Sale[]
}

function reviveDates(sales: Sale[]): Sale[] {
  return sales.map((sale) => ({
    ...sale,
    completedAt: sale.completedAt ? new Date(sale.completedAt) : null
  }))
}

function open(filePath: string): Low<SalesData> {
  return new Low<SalesData>(new JSONFile(filePath), { sales: [] })
}

/** Append-only: existing entries are never modified or removed. */
export async function appendSale(filePath: string, sale: Sale): Promise<void> {
  const db = open(filePath)
  await db.read()
  db.data.sales.push(sale)
  await db.write()
}

export async function readSales(filePath: string): Promise<Sale[]> {
  const db = open(filePath)
  await db.read()
  return reviveDates(db.data.sales)
}
