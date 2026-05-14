import { dirname, join } from 'node:path'
import { mkdirSync } from 'node:fs'
import Database from 'better-sqlite3'
import { Kysely, SqliteDialect } from 'kysely'
import type { AtlasDatabaseSchema, AtlasKysely } from './schema'

export interface AtlasDatabase {
  sqlite: Database.Database
  kysely: AtlasKysely
  path: string
  close: () => Promise<void>
}

export function defaultDatabasePath(userDataPath: string): string {
  return process.env.ATLAS_DB_PATH ?? join(userDataPath, 'atlas.db')
}

export function openAtlasDatabase(databasePath: string): AtlasDatabase {
  mkdirSync(dirname(databasePath), { recursive: true })

  const sqlite = new Database(databasePath)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')

  const kysely = new Kysely<AtlasDatabaseSchema>({
    dialect: new SqliteDialect({ database: sqlite }),
  })

  return {
    sqlite,
    kysely,
    path: databasePath,
    close: async () => {
      await kysely.destroy()
      sqlite.close()
    },
  }
}

