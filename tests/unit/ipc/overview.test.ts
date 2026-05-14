import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import { getOverviewSummary } from '../../../src/main/overview'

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

function setupProject() {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-overview-'))
  tempDirs.push(dir)
  initializeMainDatabase(dir)
  const repos = getRepositories()
  const now = new Date().toISOString()
  repos.projects.upsert({
    id: 'P_OV',
    name: 'Overview project',
    goal: '降低 24h 内取消订单占比',
    current_stage: 'architect',
    is_seed: 0,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  })
  repos.briefs.upsert({
    id: 'B_OV',
    project_id: 'P_OV',
    body: '这是一个足够长的 brief，用来表达目标、边界和未知项。'.repeat(4),
    highlights: '[]',
    word_count: 64,
    saved_at: now,
    version: 1,
  })
  repos.anchors.upsert({
    id: 'A_OV_GOAL',
    project_id: 'P_OV',
    kind: 'BIG_GOAL',
    idx: 'G0',
    title: '降低取消率',
    body: null,
    fresh: 1,
    ord: 0,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  })
  repos.nodes.upsert({
    id: 'N_OV_D1',
    project_id: 'P_OV',
    col: 'demand',
    kind: 'demand',
    state: 'candidate',
    title: '取消前确认',
    body: null,
    pos_y: 0,
    height: 94,
    extra: '{}',
    created_at: now,
    updated_at: now,
    version: 1,
    deleted_at: null,
  })
  for (const id of ['REQ-1', 'REQ-2']) {
    repos.requirements.upsert({
      id,
      project_id: 'P_OV',
      draft_id: null,
      title: id,
      conclusion: null,
      demand: id,
      priority: 'P0',
      state: 'ready',
      importance: 80,
      urgency: 70,
      axis_method: 'imp_urg',
      locked_at: now,
      created_at: now,
      updated_at: now,
      version: 1,
      deleted_at: null,
    })
  }
  repos.structure_nodes.upsert({
    id: 'AR_P_OV_API',
    project_id: 'P_OV',
    kind: 'api',
    title: 'POST /orders/:id/cancel',
    description: null,
    fields: '[]',
    pos_x: 0,
    pos_y: 0,
    created_at: now,
    updated_at: now,
    version: 1,
    deleted_at: null,
  })
  repos.structure_req_bindings.upsert({
    structure_node_id: 'AR_P_OV_API',
    req_id: 'REQ-1',
    decision_ids: '[]',
  })
  repos.deliverable_docs.upsert({
    id: 'DOC_P_OV_contract',
    project_id: 'P_OV',
    kind: 'contract',
    filename: 'implementation-contract.md',
    content: '# contract',
    meta: '{}',
    generated_at: now,
    version: 1,
  })
  repos.preflight_results.upsert({
    id: 'PF_P_OV_req-binding',
    project_id: 'P_OV',
    rule_id: 'req-binding',
    passed: 0,
    passed_n: 1,
    total: 2,
    details: JSON.stringify({
      label: '每个需求合同都有前后端引用',
      failures: [
        {
          id: 'req-binding',
          title: 'REQ-2',
          message: 'REQ-2 缺少前端动线引用。',
          route: '/decide',
          severity: 'blocker',
          targetId: 'REQ-2',
        },
      ],
    }),
    ran_at: now,
  })
}

describe('overview summary', () => {
  it('aggregates stations, blockers, and deliverable readiness', () => {
    setupProject()

    const summary = getOverviewSummary('P_OV')

    expect(summary.currentStage).toBe('architect')
    expect(summary.stations).toHaveLength(6)
    expect(summary.stations.find((station) => station.id === 'architect')?.state).toBe('now')
    expect(summary.deliverables.find((item) => item.kind === 'contract')?.status).toBe('READY')
    expect(summary.stats.handoffReady).toBe(1)
    expect(summary.blockers[0]?.title).toBe('REQ-2')
    expect(summary.blockers[0]?.route).toBe('/decide')
  })
})
