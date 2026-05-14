import type Database from 'better-sqlite3'
import type { ProjectRow } from '../../shared/types/project'
import type { SeedResetReservationV2Output } from '../../shared/types/seed'
import { generateAcceptanceChecklist, generateGraphDocument, generateImplementationContract } from '../doc'
import { ensureArchitectSeed } from '../ipc/architect'
import { ensureBrainstormSeed, generateOutputs } from '../ipc/brainstorm'
import { ensureStoryboardSeed } from '../ipc/storyboard'
import { runPreflight } from '../preflight'
import type { RepositoryRegistry } from '../db/repos'
import type { RowData } from '../db/repos/base'

export const RESERVATION_V2_PROJECT_ID = 'P_RESERVATION_V2'
const SEED_META_KEY = 'seeded'
const PROJECT_NAME = 'Reservation v2 — late-cancel policy'
const PROJECT_GOAL = '降低 24h 内取消订单的占比'

const BRIEF = [
  '我们订单台账里现在最难看的指标是 24h 内取消率，最近三个月一直爬升。',
  '看了数据，大头是周末晚高峰的「冲动下单又反悔」，不是用户操作失误。',
  '我想做一版 v2 的取消策略，让下单 1h 后取消要承担一些成本，但绝对不能让真实有事的用户被罚到。',
  '这次只动后端策略和确认弹窗，不重写订单详情页。三周内能上灰度。',
].join('\n\n')

export function ensureReservationV2Seed(
  sqlite: Database.Database,
  repos: RepositoryRegistry,
): SeedResetReservationV2Output {
  const seeded = repos.seed_meta.get(SEED_META_KEY)
  const project = repos.projects.get(RESERVATION_V2_PROJECT_ID) as RowData | null
  if (seeded && project) {
    return buildOutput(repos, project)
  }
  return seedReservationV2(sqlite, repos, { force: false })
}

export function resetReservationV2Seed(
  sqlite: Database.Database,
  repos: RepositoryRegistry,
): SeedResetReservationV2Output {
  return seedReservationV2(sqlite, repos, { force: true })
}

function seedReservationV2(
  sqlite: Database.Database,
  repos: RepositoryRegistry,
  options: { force: boolean },
): SeedResetReservationV2Output {
  const seededAt = new Date().toISOString()
  const seedCore = sqlite.transaction(() => {
    if (options.force) {
      sqlite.prepare('delete from projects where id = ?').run(RESERVATION_V2_PROJECT_ID)
      sqlite.prepare('delete from seed_meta where key = ?').run(SEED_META_KEY)
    }

    const project = repos.projects.upsert({
      id: RESERVATION_V2_PROJECT_ID,
      name: PROJECT_NAME,
      goal: PROJECT_GOAL,
      current_stage: 'handoff',
      is_seed: 1,
      created_at: seededAt,
      updated_at: seededAt,
      deleted_at: null,
    })

    seedFrame(repos, seededAt)
    ensureBrainstormSeed(RESERVATION_V2_PROJECT_ID)
    seedGeneratedDrafts(repos, seededAt)
    seedContract(repos, seededAt)
    ensureArchitectSeed(RESERVATION_V2_PROJECT_ID)
    ensureStoryboardSeed(RESERVATION_V2_PROJECT_ID)
    seedAcceptance(repos)
    repos.seed_meta.upsert({ key: SEED_META_KEY, value: seededAt })

    return project
  })

  const project = seedCore() as RowData
  generateImplementationContract(RESERVATION_V2_PROJECT_ID)
  generateGraphDocument(RESERVATION_V2_PROJECT_ID)
  generateAcceptanceChecklist(RESERVATION_V2_PROJECT_ID)
  runPreflight(RESERVATION_V2_PROJECT_ID)

  return buildOutput(repos, project, seededAt)
}

function seedFrame(repos: RepositoryRegistry, now: string): void {
  repos.briefs.upsert({
    id: `B_${RESERVATION_V2_PROJECT_ID}`,
    project_id: RESERVATION_V2_PROJECT_ID,
    body: BRIEF,
    highlights: JSON.stringify(highlightsFor(BRIEF)),
    word_count: countBriefWords(BRIEF),
    saved_at: now,
    version: 1,
  })

  const anchors = [
    {
      kind: 'BIG_GOAL',
      idx: 'G0',
      title: '降低 24h 内取消订单占比',
      body: '方向，不是拆解结论；后续所有取证都围绕用户主动取消、履约原因与灰度交付。',
      fresh: 1,
    },
    {
      kind: 'BOUNDARY',
      idx: 'B1',
      title: '周末晚高峰、真实有事用户、商家拒单、三周灰度',
      body: '来自 brief 的初始边界，进入 02 作为聚类材料。',
      fresh: 0,
    },
    {
      kind: 'BOUNDARY',
      idx: 'B2',
      title: '只动后端策略和确认弹窗',
      body: '本轮不重写订单详情页，不改退款流程。',
      fresh: 0,
    },
    {
      kind: 'UNKNOWN',
      idx: 'Q',
      title: '取消率口径、惩罚口径、VIP 权益影响仍待分析',
      body: '现在写成 KR 或 NG 都太早，进入 02 聚类后再锁定。',
      fresh: 0,
    },
  ] as const

  anchors.forEach((anchor, index) => {
    repos.anchors.upsert({
      id: `A_${RESERVATION_V2_PROJECT_ID}_${anchor.idx}`,
      project_id: RESERVATION_V2_PROJECT_ID,
      kind: anchor.kind,
      idx: anchor.idx,
      title: anchor.title,
      body: anchor.body,
      fresh: anchor.fresh,
      ord: index,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    })
  })
}

function seedGeneratedDrafts(repos: RepositoryRegistry, now: string): void {
  const output = generateOutputs(RESERVATION_V2_PROJECT_ID)
  for (const requirement of output.requirements) {
    const ready = requirement.state === 'ready'
    repos.requirement_drafts.upsert({
      id: requirement.id,
      project_id: RESERVATION_V2_PROJECT_ID,
      source_node: requirement.sourceNode,
      name: requirement.title,
      priority: ready ? 'P0' : 'P1',
      one_liner: requirement.body,
      background: '由 02 归纳工作台从材料、场景、目标、KR/NG 链路自动生成。',
      what_to_do: requirement.body,
      boundary: requirement.sources.join(' / '),
      prd_score: ready ? 84 : 68,
      status: 'locked',
      created_at: now,
      updated_at: now,
      version: 1,
    })
  }

  for (const id of ['N1', 'N2']) {
    const nodeId = `N_${RESERVATION_V2_PROJECT_ID}_${id}`
    const existing = repos.nodes.get(nodeId)
    if (existing) {
      repos.nodes.update(nodeId, { state: 'resolved', updated_at: now })
    }
  }
}

function seedContract(repos: RepositoryRegistry, now: string): void {
  const requirements = [
    {
      id: 'REQ-1',
      draftId: 'R1',
      title: '晚高峰冲动取消要被拦一下',
      conclusion: '下单后 1h 内取消需要先展示成本与可免责状态。',
      demand:
        '为了降低周末晚高峰冲动取消，在订单详情取消链路中，需要先预览费用并二次确认，因为用户需要看见履约损耗后再决定是否取消。',
      priority: 'P0',
      importance: 88,
      urgency: 86,
      sources: ['O1', 'S1', 'S4', 'P1', 'D1', 'D3'],
    },
    {
      id: 'REQ-2',
      draftId: 'R2',
      title: '真实用户不能被误伤',
      conclusion: '商家拒单、未备餐前取消、VIP 权益和首次取消需要豁免。',
      demand:
        '为了保护真实有事用户，在费用规则中需要识别商家拒单、备餐状态、VIP 和首次取消，因为惩罚策略不能把履约问题算成用户责任。',
      priority: 'P1',
      importance: 82,
      urgency: 64,
      sources: ['S2', 'S3', 'C1', 'Q4', 'D2', 'C2'],
    },
    {
      id: 'REQ-3',
      draftId: 'R3',
      title: '灰度只约束本轮最小实现',
      conclusion: '本轮只交付策略、确认弹窗、审计事件和结果回写。',
      demand:
        '为了三周内可灰度，在取消成功和失败分支中需要记录事件、状态和审计信息，因为后续复盘必须能区分策略效果与异常回落。',
      priority: 'P2',
      importance: 58,
      urgency: 48,
      sources: ['O3', 'N2', 'D4'],
    },
  ]

  for (const req of requirements) {
    repos.requirements.upsert({
      id: req.id,
      project_id: RESERVATION_V2_PROJECT_ID,
      draft_id: req.draftId,
      title: req.title,
      conclusion: req.conclusion,
      demand: req.demand,
      priority: req.priority,
      state: 'ready',
      importance: req.importance,
      urgency: req.urgency,
      axis_method: 'requirement',
      locked_at: now,
      created_at: now,
      updated_at: now,
      version: 1,
      deleted_at: null,
    })

    for (const source of req.sources) {
      repos.req_sources.upsert({
        req_id: req.id,
        source_id: source,
        source_kind: sourceKind(source),
        is_shared: source === 'C2' || source === 'S4' ? 1 : 0,
      })
    }
  }

  const decisions = [
    {
      id: 'D1',
      title: '分级取消费用',
      body: '下单后 1h 内取消需要先预览费用，再由用户二次确认；费用按履约状态和规则分级计算。',
    },
    {
      id: 'D2',
      title: '真实用户豁免',
      body: '商家拒单、未备餐前取消、VIP 保留无门槛取消与首次取消不进入用户责任；NG · 不误罚 N1 已消解。',
    },
    {
      id: 'D3',
      title: '取消前预览',
      body: '取消确认页必须先调用 POST /orders/:id/cancel-preview，展示 fee_cents 与 remain_free 后才能提交。',
    },
    {
      id: 'D4',
      title: '灰度与审计',
      body: '三周内只动后端策略和确认弹窗，不重写订单详情页，不改退款流程；NG · 不扩大工程面 N2 已消解。',
    },
  ]

  for (const decision of decisions) {
    repos.decisions.upsert({
      ...decision,
      project_id: RESERVATION_V2_PROJECT_ID,
      created_at: now,
      updated_at: now,
    })
  }
}

function seedAcceptance(repos: RepositoryRegistry): void {
  const items = [
    {
      id: `AC_${RESERVATION_V2_PROJECT_ID}_REQ1`,
      req_id: 'REQ-1',
      text: '在可取消订单上点击取消，先调用 cancel-preview，页面展示费用、免责次数与「仍要取消」。',
    },
    {
      id: `AC_${RESERVATION_V2_PROJECT_ID}_REQ2`,
      req_id: 'REQ-2',
      text: '当订单为商家锁单、未备餐前取消、VIP 或首次取消时，费用规则返回豁免并展示不可误罚说明。',
    },
    {
      id: `AC_${RESERVATION_V2_PROJECT_ID}_REQ3`,
      req_id: 'REQ-3',
      text: '提交取消成功后写入 cancellation_events，广播 OrderCancelled，并在失败分支停留规则页允许重试。',
    },
  ]

  items.forEach((item, index) => {
    repos.acceptance_items.upsert({
      id: item.id,
      draft_id: null,
      req_id: item.req_id,
      text: item.text,
      checked: 0,
      ord: index,
    })
  })
}

function buildOutput(
  repos: RepositoryRegistry,
  project: RowData,
  seededAt = String(repos.seed_meta.get(SEED_META_KEY)?.value ?? ''),
): SeedResetReservationV2Output {
  const projectId = String(project.id)
  const requirementIds = new Set(
    repos.requirements.list({ project_id: projectId }).map((row) => String(row.id)),
  )
  return {
    project: project as unknown as ProjectRow,
    seededAt,
    counts: {
      acceptanceItems: repos.acceptance_items
        .list()
        .filter((row) => requirementIds.has(String(row.req_id))).length,
      anchors: repos.anchors.list({ project_id: projectId }).length,
      brainstormEdges: repos.edges.list({ project_id: projectId }).length,
      brainstormNodes: repos.nodes.list({ project_id: projectId }).length,
      deliverableDocs: repos.deliverable_docs.list({ project_id: projectId }).length,
      flowEdges: repos.flow_edges.list({ project_id: projectId }).length,
      pageNodes: repos.page_nodes.list({ project_id: projectId }).length,
      preflightResults: repos.preflight_results.list({ project_id: projectId }).length,
      requirements: repos.requirements.list({ project_id: projectId }).length,
      structureEdges: repos.structure_edges.list({ project_id: projectId }).length,
      structureNodes: repos.structure_nodes.list({ project_id: projectId }).length,
    },
  }
}

function highlightsFor(brief: string) {
  return [
    '24h 内取消率',
    '大头是周末晚高峰的「冲动下单又反悔」',
    '下单 1h 后取消要承担一些成本',
    '不能让真实有事的用户被罚到',
    '不重写订单详情页',
  ].flatMap((phrase) => {
    const start = brief.indexOf(phrase)
    return start >= 0 ? [{ type: 'pick', start, end: start + phrase.length }] : []
  })
}

function countBriefWords(body: string): number {
  return body.replace(/\s/g, '').length
}

function sourceKind(id: string): string {
  if (id.startsWith('O') || id.startsWith('KR')) {
    return 'anchor'
  }
  if (id.startsWith('S')) {
    return 'scenario'
  }
  if (id.startsWith('P')) {
    return 'problem'
  }
  if (id.startsWith('Q')) {
    return 'question'
  }
  if (id.startsWith('C')) {
    return 'constraint'
  }
  if (id.startsWith('D')) {
    return 'decision'
  }
  if (id.startsWith('N')) {
    return 'ng'
  }
  return 'requirement'
}
