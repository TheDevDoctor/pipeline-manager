import { config as loadEnv } from 'dotenv'
loadEnv({ path: '.env.local' })
loadEnv() // also load .env as a fallback
import { defineConfig } from 'drizzle-kit'

const url = process.env.DATABASE_URL
if (!url) {
  throw new Error('DATABASE_URL is not set — copy .env.example to .env.local and fill in your Neon/Postgres connection string')
}

export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './src/lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: { url },
})
