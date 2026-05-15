import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import { generateOutputs, listGraph, upsertNode } from '../../../src/main/ipc/brainstorm'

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
  const dir = mkdtempSync(join(tmpdir(), 'atlas-bs-'))
  tempDirs.push(dir)
  initializeMainDatabase(dir)
  const now = new Date().toISOString()
  getRepositories().projects.upsert({
    id: 'P_BS',
    name: 'Brainstorm project',
    goal: null,
    current_stage: 'brainstorm',
    is_seed: options.seed ? 1 : 0,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  })
}

describe('brainstorm IPC helpers', () => {
  it('seeds the 02 graph with prototype nodes and weighted edges', () => {
    setupProject({ seed: true })

    const graph = listGraph('P_BS')

    expect(graph.nodes).toHaveLength(21)
    expect(graph.edges).toHaveLength(27)
    expect(graph.nodes.find((node) => node.id === 'N_P_BS_M0')?.col).toBe('material')
    expect(graph.edges.find((edge) => edge.id === 'E_P_BS_M0_S1')?.weight).toBe(8)
  })

  it('leaves regular projects empty until the user adds cards', () => {
    setupProject()

    const graph = listGraph('P_BS')
    const output = generateOutputs('P_BS')

    expect(graph.nodes).toHaveLength(0)
    expect(graph.edges).toHaveLength(0)
    expect(output.pack.requirements).toBe(0)
    expect(output.tree).toHaveLength(0)
  })

  it('upserts node y-position without changing its column', () => {
    setupProject()
    listGraph('P_BS')

    const graph = upsertNode({
      projectId: 'P_BS',
      node: {
        id: 'N_P_BS_M0',
        col: 'material',
        kind: 'material',
        title: '大目标案由',
        body: 'updated',
        pos_y: 220,
      },
    })

    const m0 = graph.nodes.find((node) => node.id === 'N_P_BS_M0')
    expect(m0?.col).toBe('material')
    expect(m0?.pos_y).toBe(220)
  })

  it('generates a read-only output package from the graph', () => {
    setupProject({ seed: true })
    listGraph('P_BS')

    const output = generateOutputs('P_BS')

    expect(output.tree).toHaveLength(2)
    expect(output.pack.requirements).toBe(3)
    expect(output.requirements[0]).toMatchObject({
      id: 'R1',
      title: '取消归因细分',
      state: 'ready',
    })
    expect(output.requirements[0].sources).toContain('G1')
  })
})
