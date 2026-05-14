import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import { applyWriteOps } from '../../../src/main/ipc/ops'

const tempDirs: string[] = []

afterEach(async () => {
  await closeMainDatabase()
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

describe('applyWriteOps', () => {
  it('routes suggestion writeOps to repositories inside a transaction', () => {
    const dir = mkdtempSync(join(tmpdir(), 'atlas-ops-'))
    tempDirs.push(dir)
    initializeMainDatabase(dir)
    const now = new Date().toISOString()

    const response = applyWriteOps([
      {
        kind: 'project.upsert',
        table: 'projects',
        data: {
          id: 'P_OPS',
          name: 'Ops project',
          goal: null,
          current_stage: 'frame',
          is_seed: 0,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
      },
      {
        kind: 'anchor.upsert',
        table: 'anchors',
        data: {
          id: 'A_OPS',
          project_id: 'P_OPS',
          kind: 'BIG_GOAL',
          idx: 'G1',
          title: '降低取消理解成本',
          body: null,
          fresh: 1,
          ord: 1,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
      },
      {
        kind: 'anchor.update',
        table: 'anchors',
        key: 'A_OPS',
        patch: { title: '降低用户取消理解成本' },
      },
    ])

    expect(response.applied).toBe(3)
    expect(getRepositories().anchors.get('A_OPS')?.title).toBe('降低用户取消理解成本')
  })
})
