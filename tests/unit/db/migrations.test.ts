import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { openAtlasDatabase } from '../../../src/main/db/connection'
import { defaultMigrationsDir, runMigrations } from '../../../src/main/db/migrator'

const tempDirs: string[] = []

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

function tempDatabasePath(): string {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-db-'))
  tempDirs.push(dir)
  return join(dir, 'atlas.db')
}

describe('SQLite migrations', () => {
  it('applies 0001..0003 and seeds the fixed stage dictionary', async () => {
    const database = openAtlasDatabase(tempDatabasePath())

    try {
      const result = runMigrations(database.sqlite)
      const stages = await database.kysely
        .selectFrom('stages')
        .select(['id', 'no', 'ord'])
        .orderBy('ord')
        .execute()

      expect(result.applied).toEqual(['0001_init.sql', '0002_seed_stages.sql', '0003_indexes.sql'])
      expect(result.skipped).toEqual([])
      expect(stages.map((stage) => stage.id)).toEqual([
        'overview',
        'frame',
        'brainstorm',
        'decide',
        'architect',
        'storyboard',
        'handoff',
      ])
    } finally {
      await database.close()
    }
  })

  it('is idempotent and supports basic project insert/query through Kysely', async () => {
    const database = openAtlasDatabase(tempDatabasePath())
    const now = new Date().toISOString()

    try {
      runMigrations(database.sqlite, defaultMigrationsDir())
      const secondRun = runMigrations(database.sqlite, defaultMigrationsDir())

      await database.kysely
        .insertInto('projects')
        .values({
          id: 'P_TEST',
          name: 'Migration smoke project',
          goal: 'Verify Atlas schema',
          current_stage: 'frame',
          is_seed: 0,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        })
        .execute()

      const project = await database.kysely
        .selectFrom('projects')
        .select(['id', 'name', 'current_stage'])
        .where('id', '=', 'P_TEST')
        .executeTakeFirstOrThrow()

      expect(secondRun.applied).toEqual([])
      expect(secondRun.skipped).toEqual(['0001_init.sql', '0002_seed_stages.sql', '0003_indexes.sql'])
      expect(project).toEqual({
        id: 'P_TEST',
        name: 'Migration smoke project',
        current_stage: 'frame',
      })
    } finally {
      await database.close()
    }
  })

  it('resolves packaged migrations from Electron resources when cwd is elsewhere', () => {
    const originalCwd = process.cwd()
    const processWithResources = process as NodeJS.Process & { resourcesPath?: string }
    const originalResourcesPath = processWithResources.resourcesPath
    const tempDir = mkdtempSync(join(tmpdir(), 'atlas-migrations-'))
    tempDirs.push(tempDir)
    const resourcesDir = join(tempDir, 'resources')
    const migrationsDir = join(resourcesDir, 'migrations')
    mkdirSync(migrationsDir, { recursive: true })

    try {
      process.chdir(tempDir)
      Object.defineProperty(process, 'resourcesPath', {
        configurable: true,
        value: resourcesDir,
      })

      expect(defaultMigrationsDir()).toBe(migrationsDir)
    } finally {
      process.chdir(originalCwd)
      Object.defineProperty(process, 'resourcesPath', {
        configurable: true,
        value: originalResourcesPath,
      })
    }
  })
})
