import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import { listStoryboardGraph, selectPage } from '../../../src/main/ipc/storyboard'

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
  const dir = mkdtempSync(join(tmpdir(), 'atlas-sb-'))
  tempDirs.push(dir)
  initializeMainDatabase(dir)
  const repos = getRepositories()
  const now = new Date().toISOString()
  repos.projects.upsert({
    id: 'P_SB',
    name: 'Storyboard project',
    goal: null,
    current_stage: 'storyboard',
    is_seed: options.seed ? 1 : 0,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  })
  for (let index = 1; index <= 3; index += 1) {
    repos.requirements.upsert({
      id: `REQ-${index}`,
      project_id: 'P_SB',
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
  for (const [id, title] of [
    ['api-preview', 'POST /orders/:id/cancel-preview'],
    ['api-cancel', 'POST /orders/:id/cancel'],
  ]) {
    repos.structure_nodes.upsert({
      id: `AR_P_SB_${id}`,
      project_id: 'P_SB',
      kind: 'api',
      title,
      description: null,
      fields: '[]',
      pos_x: 0,
      pos_y: 0,
      created_at: now,
      updated_at: now,
      version: 1,
      deleted_at: null,
    })
  }
}

describe('storyboard IPC helpers', () => {
  it('seeds the 05 page flow from the prototype', () => {
    setupProject({ seed: true })

    const graph = listStoryboardGraph('P_SB')

    expect(graph.nodes).toHaveLength(12)
    expect(graph.edges).toHaveLength(12)
    expect(graph.bindings).toHaveLength(12)
    expect([...graph.structureApis].sort()).toEqual([
      'POST /orders/:id/cancel',
      'POST /orders/:id/cancel-preview',
    ])
    expect(graph.nodes.find((node) => node.id === 'SB_P_SB_P2')?.selected).toBe(1)
  })

  it('does not inject prototype flow into regular projects', () => {
    setupProject()

    const graph = listStoryboardGraph('P_SB')

    expect(graph.nodes).toHaveLength(0)
    expect(graph.edges).toHaveLength(0)
    expect(graph.bindings).toHaveLength(0)
  })

  it('persists selected page as a single row', () => {
    setupProject({ seed: true })
    listStoryboardGraph('P_SB')

    const graph = selectPage({ projectId: 'P_SB', pageNodeId: 'SB_P_SB_P3' })

    expect(graph.nodes.filter((node) => node.selected === 1)).toHaveLength(1)
    expect(graph.nodes.find((node) => node.id === 'SB_P_SB_P3')?.selected).toBe(1)
  })
})
