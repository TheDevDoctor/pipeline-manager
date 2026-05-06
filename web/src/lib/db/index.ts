import { config as loadEnv } from 'dotenv'
loadEnv({ path: '.env.local' })
loadEnv() // also load .env as a fallback
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const url = process.env.DATABASE_URL
if (!url) {
  throw new Error('DATABASE_URL is not set — copy .env.example to .env.local and fill in your Neon/Postgres connection string')
}

// `prepare: false` is required when DATABASE_URL points at Neon's pooled (pgbouncer) endpoint;
// it is harmless against the unpooled endpoint, so we set it once for both local and production.
const client = postgres(url, { prepare: false })

export const db = drizzle(client, { schema })
