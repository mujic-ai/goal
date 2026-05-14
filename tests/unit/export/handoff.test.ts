import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import { exportHandoffZip } from '../../../src/main/export/handoff'
import {
  RESERVATION_V2_PROJECT_ID,
  ensureReservationV2Seed,
} from '../../../src/main/seed/reservation-v2'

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

function setupSeededDatabase() {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-export-'))
  tempDirs.push(dir)
  const database = initializeMainDatabase(dir)
  ensureReservationV2Seed(database.sqlite, getRepositories())
}

describe('handoff export', () => {
  it('writes a zip with all three deliverables and a manifest', () => {
    setupSeededDatabase()

    const output = exportHandoffZip(RESERVATION_V2_PROJECT_ID)
    const entries = execFileSync('unzip', ['-Z1', output.path], { encoding: 'utf8' })
      .trim()
      .split('\n')
      .sort()
    const manifest = JSON.parse(
      execFileSync('unzip', ['-p', output.path, 'manifest.json'], { encoding: 'utf8' }),
    ) as { schema: string; docs: string[] }

    expect(entries).toEqual([
      'acceptance-checklist.md',
      'graph-document.json',
      'implementation-contract.md',
      'manifest.json',
    ])
    expect(manifest.schema).toBe('atlas-handoff.v1')
    expect(manifest.docs).toContain('implementation-contract.md')
    expect(output.size).toBeGreaterThan(1000)
  })
})
