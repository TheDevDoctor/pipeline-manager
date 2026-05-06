import { db } from '../db'
import { markets } from '../db/schema'
import { eq } from 'drizzle-orm'
import type { Market } from '../types/clients'

export function parseMarket(raw: typeof markets.$inferSelect): Market {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.name,
    flagEmoji: raw.flagEmoji,
    strategyTrends: JSON.parse(raw.strategyTrends ?? '[]'),
    consultingImplications: JSON.parse(raw.consultingImplications ?? '[]'),
    year: raw.year,
    updatedAt: raw.updatedAt,
  }
}

export async function getMarkets(): Promise<Market[]> {
  const rows = (await db.select().from(markets))
  return rows.map(parseMarket)
}

export async function getMarketByCode(code: string): Promise<Market | null> {
  const row = (await db.select().from(markets).where(eq(markets.code, code.toUpperCase())))[0]
  return row ? parseMarket(row) : null
}
