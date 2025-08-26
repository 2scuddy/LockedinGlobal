import { drizzle } from 'drizzle-orm/neon-http'
import { neon } from '@neondatabase/serverless'
import * as schema from './schema'
import * as relations from './relations'

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set')
}

const sql = neon(process.env.DATABASE_URL)

export const db = drizzle(sql, { 
  schema: { ...schema, ...relations },
  logger: process.env.NODE_ENV === 'development'
})

export type Database = typeof db

// Export all schema types for use throughout the application
export * from './schema'
export * from './relations'