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
  const rows = db.select().from(markets).all()
  return rows.map(parseMarket)
}

export async function getMarketByCode(code: string): Promise<Market | null> {
  const row = db.select().from(markets).where(eq(markets.code, code.toUpperCase())).get()
  return row ? parseMarket(row) : null
}
