import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import { listArchitectGraph, upsertNode } from '../../../src/main/ipc/architect'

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

function setupProject(options: { seed?: boolean } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-ar-'))
  tempDirs.push(dir)
  initializeMainDatabase(dir)
  const repos = getRepositories()
  const now = new Date().toISOString()
  repos.projects.upsert({
    id: 'P_AR',
    name: 'Architect project',
    goal: null,
    current_stage: 'architect',
    is_seed: options.seed ? 1 : 0,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  })
  for (let index = 1; index <= 3; index += 1) {
    repos.requirements.upsert({
      id: `REQ-${index}`,
      project_id: 'P_AR',
      draft_id: null,
      title: `Requirement ${index}`,
      conclusion: null,
      demand: null,
      priority: 'P0',
      state: 'ready',
      importance: 70,
      urgency: 70,
      axis_method: 'imp_urg',
      locked_at: now,
      created_at: now,
      updated_at: now,
      version: 1,
      deleted_at: null,
    })
  }
  repos.req_sources.upsert({
    req_id: 'REQ-1',
    source_id: 'O1',
    source_kind: 'anchor',
    is_shared: 0,
  })
}

describe('architect IPC helpers', () => {
  it('seeds the 04 structure graph and binds every prototype node', () => {
    setupProject({ seed: true })

    const graph = listArchitectGraph('P_AR')

    expect(graph.nodes).toHaveLength(8)
    expect(graph.edges).toHaveLength(7)
    expect(graph.bindings).toHaveLength(8)
    expect(graph.nodes.find((node) => node.id === 'AR_P_AR_svc-cancel')?.kind).toBe('service')
    expect(graph.requirements.find((req) => req.id === 'REQ-1')?.output).toContain('D3')
  })

  it('does not inject prototype structure into regular projects', () => {
    setupProject()

    const graph = listArchitectGraph('P_AR')

    expect(graph.nodes).toHaveLength(0)
    expect(graph.edges).toHaveLength(0)
    expect(graph.bindings).toHaveLength(0)
  })

  it('upserts node position while keeping its REQ binding', () => {
    setupProject({ seed: true })
    listArchitectGraph('P_AR')

    const graph = upsertNode({
      projectId: 'P_AR',
      node: {
        id: 'AR_P_AR_svc-cancel',
        kind: 'service',
        title: 'CancellationService',
        pos_x: 310,
        pos_y: 140,
      },
      bindings: [
        {
          structure_node_id: 'AR_P_AR_svc-cancel',
          req_id: 'REQ-1',
          decision_ids: JSON.stringify(['D1']),
        },
      ],
    })

    const node = graph.nodes.find((item) => item.id === 'AR_P_AR_svc-cancel')
    expect(node?.pos_x).toBe(310)
    expect(node?.pos_y).toBe(140)
    expect(graph.bindings.some((binding) => binding.structure_node_id === node?.id)).toBe(true)
  })
})
