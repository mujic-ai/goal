import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import { checkStage, runPreflight } from '../../../src/main/preflight'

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

function setupProject(options: { omitSecondPageBinding?: boolean } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-preflight-'))
  tempDirs.push(dir)
  initializeMainDatabase(dir)
  const repos = getRepositories()
  const now = new Date().toISOString()
  repos.projects.upsert({
    id: 'P_PF',
    name: 'Preflight project',
    goal: '降低 24h 内取消订单占比',
    current_stage: 'handoff',
    is_seed: 0,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  })
  for (const req of [
    ['REQ-1', '取消前确认与费用预览'],
    ['REQ-2', 'VIP 豁免取消惩罚'],
  ] as const) {
    repos.requirements.upsert({
      id: req[0],
      project_id: 'P_PF',
      draft_id: null,
      title: req[1],
      conclusion: null,
      demand: req[1],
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
    repos.req_sources.upsert({
      req_id: req[0],
      source_id: `${req[0]}-SRC`,
      source_kind: 'anchor',
      is_shared: 0,
    })
  }
  repos.decisions.upsert({
    id: 'D_PF',
    project_id: 'P_PF',
    title: '锁定范围',
    body: '确认取消策略、VIP 豁免和前端动线。',
    created_at: now,
    updated_at: now,
  })
  for (const node of [
    ['AR_P_PF_orders', 'table', 'orders', '订单表增加取消字段。', 'REQ-1'],
    ['AR_P_PF_cancel-api', 'api', 'POST /orders/:id/cancel', '取消接口。', 'REQ-1'],
    [
      'AR_P_PF_fee-rule',
      'rule',
      'FeeRule',
      'when 订单创建 1h 内 then 收取分级费用 except VIP。',
      'REQ-2',
    ],
  ] as const) {
    repos.structure_nodes.upsert({
      id: node[0],
      project_id: 'P_PF',
      kind: node[1],
      title: node[2],
      description: node[3],
      fields: JSON.stringify({ businessId: node[0], fields: [['cancel_fee', 'decimal']] }),
      pos_x: 0,
      pos_y: 0,
      created_at: now,
      updated_at: now,
      version: 1,
      deleted_at: null,
    })
    repos.structure_req_bindings.upsert({
      structure_node_id: node[0],
      req_id: node[4],
      decision_ids: JSON.stringify(['D_PF']),
    })
  }
  for (const page of [
    ['SB_P_PF_P1', 'page', '订单详情', '显示取消入口', 'REQ-1'],
    ['SB_P_PF_R1', 'request', '提交取消', 'POST /orders/:id/cancel', 'REQ-1'],
    ['SB_P_PF_P2', 'page', '取消成功', 'VIP 不展示费用', 'REQ-2'],
  ] as const) {
    repos.page_nodes.upsert({
      id: page[0],
      project_id: 'P_PF',
      kind: page[1],
      title: page[2],
      caption: page[3],
      meta: JSON.stringify({ businessId: page[0] }),
      pos_x: 0,
      pos_y: 0,
      mini_ui: null,
      selected: 0,
      created_at: now,
      updated_at: now,
      version: 1,
      deleted_at: null,
    })
    if (!(options.omitSecondPageBinding && page[0] === 'SB_P_PF_P2')) {
      repos.page_req_bindings.upsert({
        page_node_id: page[0],
        req_id: page[4],
        contract: page[4],
      })
    }
  }
  for (const item of [
    ['AC_PF_1', 'REQ-1', '提交取消请求时调用 POST /orders/:id/cancel。'],
    ['AC_PF_2', 'REQ-2', 'VIP 取消成功页不展示惩罚费用。'],
  ] as const) {
    repos.acceptance_items.upsert({
      id: item[0],
      draft_id: null,
      req_id: item[1],
      text: item[2],
      checked: 0,
      ord: item[0].endsWith('1') ? 1 : 2,
    })
  }
}

describe('preflight runner', () => {
  it('runs and persists all 7 handoff checks', () => {
    setupProject()

    const report = runPreflight('P_PF')

    expect(report.passed).toBe(true)
    expect(report.items).toHaveLength(7)
    expect(report.items.map((item) => item.id)).toContain('api-referenced')
    expect(getRepositories().preflight_results.list({ project_id: 'P_PF' })).toHaveLength(7)
    expect(checkStage('P_PF', 'storyboard').status).toBe('ok')
  })

  it('reports blockers when trace bindings are missing', () => {
    setupProject({ omitSecondPageBinding: true })

    const report = runPreflight('P_PF')
    const reqBinding = report.items.find((item) => item.id === 'req-binding')
    const stage = checkStage('P_PF', 'storyboard')

    expect(report.passed).toBe(false)
    expect(reqBinding?.passed).toBe(false)
    expect(stage.status).toBe('blockers')
    expect(stage.blockers.map((item) => item.message).join(' ')).toContain('未绑定需求合同')
  })
})
