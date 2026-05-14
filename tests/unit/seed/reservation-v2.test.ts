import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import {
  RESERVATION_V2_PROJECT_ID,
  ensureReservationV2Seed,
  resetReservationV2Seed,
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
  const dir = mkdtempSync(join(tmpdir(), 'atlas-seed-'))
  tempDirs.push(dir)
  const database = initializeMainDatabase(dir)
  const repos = getRepositories()
  ensureReservationV2Seed(database.sqlite, repos)
  return repos
}

describe('Reservation v2 seed data', () => {
  it('creates the complete six-stage sample project on first initialization', () => {
    const repos = setupSeededDatabase()

    expect(repos.seed_meta.get('seeded')?.value).toBeTruthy()
    expect(repos.projects.get(RESERVATION_V2_PROJECT_ID)).toMatchObject({
      current_stage: 'handoff',
      is_seed: 1,
      name: 'Reservation v2 — late-cancel policy',
    })
    expect(repos.briefs.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(1)
    expect(repos.anchors.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(4)
    expect(repos.nodes.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(21)
    expect(repos.edges.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(27)
    expect(repos.requirement_drafts.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(3)
    expect(repos.requirements.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(3)
    expect(repos.decisions.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(4)
    expect(repos.structure_nodes.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(8)
    expect(repos.structure_edges.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(7)
    expect(repos.page_nodes.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(12)
    expect(repos.flow_edges.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(12)
    expect(repos.deliverable_docs.list({ project_id: RESERVATION_V2_PROJECT_ID })).toHaveLength(3)

    const preflight = repos.preflight_results.list({ project_id: RESERVATION_V2_PROJECT_ID })
    expect(preflight).toHaveLength(7)
    expect(preflight.every((row) => row.passed === 1)).toBe(true)
  })

  it('resets the sample project back to the canonical seed', () => {
    const repos = setupSeededDatabase()
    repos.projects.update(RESERVATION_V2_PROJECT_ID, { name: 'Changed locally' })

    const result = resetReservationV2Seed(getMainDatabase().sqlite, repos)

    expect(result.project.name).toBe('Reservation v2 — late-cancel policy')
    expect(repos.projects.get(RESERVATION_V2_PROJECT_ID)?.name).toBe(
      'Reservation v2 — late-cancel policy',
    )
    expect(result.counts.deliverableDocs).toBe(3)
    expect(result.counts.preflightResults).toBe(7)
  })
})
