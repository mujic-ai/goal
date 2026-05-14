import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import {
  generateAcceptanceChecklist,
  generateGraphDocument,
  generateImplementationContract,
} from '../../../src/main/doc'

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
  const dir = mkdtempSync(join(tmpdir(), 'atlas-doc-'))
  tempDirs.push(dir)
  initializeMainDatabase(dir)
  const repos = getRepositories()
  const now = new Date().toISOString()
  repos.projects.upsert({
    id: 'P_DOC',
    name: 'Doc project',
    goal: '降低 24h 内取消订单占比',
    current_stage: 'handoff',
    is_seed: 0,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  })
  repos.requirements.upsert({
    id: 'REQ-1',
    project_id: 'P_DOC',
    draft_id: null,
    title: '取消前确认与费用预览',
    conclusion: null,
    demand: '展示费用预览并执行取消',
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
  repos.req_sources.upsert({
    req_id: 'REQ-1',
    source_id: 'O1',
    source_kind: 'anchor',
    is_shared: 0,
  })
  repos.structure_nodes.upsert({
    id: 'AR_P_DOC_api-cancel',
    project_id: 'P_DOC',
    kind: 'api',
    title: 'POST /orders/:id/cancel',
    description: '提交取消请求。',
    fields: JSON.stringify({ businessId: 'api-cancel', fields: [['body: reason?']] }),
    pos_x: 0,
    pos_y: 0,
    created_at: now,
    updated_at: now,
    version: 1,
    deleted_at: null,
  })
  repos.structure_req_bindings.upsert({
    structure_node_id: 'AR_P_DOC_api-cancel',
    req_id: 'REQ-1',
    decision_ids: JSON.stringify(['D1']),
  })
  repos.page_nodes.upsert({
    id: 'SB_P_DOC_R2',
    project_id: 'P_DOC',
    kind: 'request',
    title: '提交取消请求',
    caption: 'POST /orders/:id/cancel',
    meta: JSON.stringify({ businessId: 'R2', contract: 'D1 · API' }),
    pos_x: 0,
    pos_y: 0,
    mini_ui: null,
    selected: 0,
    created_at: now,
    updated_at: now,
    version: 1,
    deleted_at: null,
  })
  repos.page_req_bindings.upsert({
    page_node_id: 'SB_P_DOC_R2',
    req_id: 'REQ-1',
    contract: 'D1 · API',
  })
}

describe('deliverable generators', () => {
  it('generates stable contract, graph, and acceptance deliverables', () => {
    setupProject()

    const contract = generateImplementationContract('P_DOC')
    const graph = generateGraphDocument('P_DOC')
    const acceptance = generateAcceptanceChecklist('P_DOC')
    const secondContract = generateImplementationContract('P_DOC')

    expect(contract.markdown).toBe(secondContract.markdown)
    expect(contract.markdown).toContain('需求锚点矩阵')
    expect(graph.graph.schema).toBe('v2')
    expect(graph.json).toContain('POST /orders/:id/cancel')
    expect(acceptance.markdown).toContain('取消前确认与费用预览')
    expect(getRepositories().deliverable_docs.list({ project_id: 'P_DOC' })).toHaveLength(3)
  })
})
