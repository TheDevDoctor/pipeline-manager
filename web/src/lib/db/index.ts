import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import path from 'path'
import * as schema from './schema'

const dbPath = path.join(process.cwd(), 'pipeline.db')
const sqlite = new Database(dbPath)

if (process.env.NODE_ENV !== 'production') {
  sqlite.pragma('journal_mode = WAL')
}

export const db = drizzle(sqlite, { schema })
