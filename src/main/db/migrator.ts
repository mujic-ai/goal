import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type Database from 'better-sqlite3'

export interface MigrationResult {
  applied: string[]
  skipped: string[]
}

export function defaultMigrationsDir(): string {
  return process.env.ATLAS_MIGRATIONS_DIR ?? join(process.cwd(), 'src/main/db/migrations')
}

export function runMigrations(
  sqlite: Database.Database,
  migrationsDir = defaultMigrationsDir(),
): MigrationResult {
  if (!existsSync(migrationsDir)) {
    throw new Error(`Migrations directory not found: ${migrationsDir}`)
  }

  sqlite.exec(`
    create table if not exists migrations (
      id integer primary key autoincrement,
      name text not null unique,
      applied_at text not null
    );
  `)

  const files = readdirSync(migrationsDir)
    .filter((file) => /^\d{4}_.+\.sql$/.test(file))
    .sort()

  const appliedRows = sqlite.prepare('select name from migrations order by name').all() as {
    name: string
  }[]
  const appliedNames = new Set(appliedRows.map((row) => row.name))
  const applied: string[] = []
  const skipped: string[] = []

  const applyOne = sqlite.transaction((name: string, sql: string) => {
    sqlite.exec(sql)
    sqlite
      .prepare('insert into migrations (name, applied_at) values (?, ?)')
      .run(name, new Date().toISOString())
  })

  for (const file of files) {
    if (appliedNames.has(file)) {
      skipped.push(file)
      continue
    }
    const sql = readFileSync(join(migrationsDir, file), 'utf8')
    applyOne(file, sql)
    applied.push(file)
  }

  return { applied, skipped }
}

