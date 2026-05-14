import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { openAtlasDatabase } from '../../../src/main/db/connection'
import { runMigrations } from '../../../src/main/db/migrator'
import { createRepositories } from '../../../src/main/db/repos'
import { VersionConflictError } from '../../../src/main/db/repos/base'

const tempDirs: string[] = []

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

function setupRepos() {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-repos-'))
  tempDirs.push(dir)
  const database = openAtlasDatabase(join(dir, 'atlas.db'))
  runMigrations(database.sqlite)
  return { database, repos: createRepositories(database) }
}

describe('table repositories', () => {
  it('upserts, lists, and soft deletes project rows', async () => {
    const { database, repos } = setupRepos()
    const now = new Date().toISOString()

    try {
      repos.projects.upsert({
        id: 'P_REPO',
        name: 'Repo test',
        goal: 'Exercise base repository',
        current_stage: 'frame',
        is_seed: 0,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      })

      expect(repos.projects.get('P_REPO')?.name).toBe('Repo test')
      expect(repos.projects.list().map((project) => project.id)).toContain('P_REPO')
      expect(repos.projects.softDelete('P_REPO')).toBe(true)
      expect(repos.projects.get('P_REPO')).toBeNull()
    } finally {
      await database.close()
    }
  })

  it('updates versioned rows with optimistic locking', async () => {
    const { database, repos } = setupRepos()
    const now = new Date().toISOString()

    try {
      repos.projects.upsert({
        id: 'P_VERSION',
        name: 'Version parent',
        goal: null,
        current_stage: 'frame',
        is_seed: 0,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      })
      repos.briefs.upsert({
        id: 'B_VERSION',
        project_id: 'P_VERSION',
        body: 'Initial brief',
        highlights: '[]',
        word_count: 2,
        saved_at: now,
        version: 1,
      })

      const updated = repos.briefs.updateWithVersion('B_VERSION', { body: 'Updated brief' }, 1)

      expect(updated.body).toBe('Updated brief')
      expect(updated.version).toBe(2)
      expect(() => repos.briefs.updateWithVersion('B_VERSION', { body: 'Stale' }, 1)).toThrow(
        VersionConflictError,
      )
    } finally {
      await database.close()
    }
  })

  it('handles composite-key relationship tables', async () => {
    const { database, repos } = setupRepos()
    const now = new Date().toISOString()

    try {
      repos.projects.upsert({
        id: 'P_REL',
        name: 'Relation parent',
        goal: null,
        current_stage: 'frame',
        is_seed: 0,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      })
      repos.requirements.upsert({
        id: 'REQ-REL',
        project_id: 'P_REL',
        draft_id: null,
        title: 'Composite key requirement',
        conclusion: null,
        demand: null,
        priority: 'P1',
        state: 'ready',
        importance: 50,
        urgency: 50,
        axis_method: 'imp_urg',
        locked_at: null,
        created_at: now,
        updated_at: now,
        version: 1,
        deleted_at: null,
      })
      repos.req_sources.upsert({
        req_id: 'REQ-REL',
        source_id: 'M1',
        source_kind: 'material',
        is_shared: 0,
      })

      expect(repos.req_sources.get({ req_id: 'REQ-REL', source_id: 'M1' })?.source_kind).toBe(
        'material',
      )
      expect(repos.req_sources.softDelete({ req_id: 'REQ-REL', source_id: 'M1' })).toBe(true)
      expect(repos.req_sources.get({ req_id: 'REQ-REL', source_id: 'M1' })).toBeNull()
    } finally {
      await database.close()
    }
  })
})
