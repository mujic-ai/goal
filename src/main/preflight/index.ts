import type {
  PreflightDetail,
  PreflightItem,
  PreflightReport,
  PreflightRuleId,
  PreflightStageCheckReport,
} from '../../shared/types/preflight'
import { getRepositories } from '../db/bootstrap'
import type { RowData } from '../db/repos/base'
import { parseJson, stableStringify } from '../doc/snapshot'

interface PreflightSnapshot {
  acceptanceItems: RowData[]
  anchors: RowData[]
  briefs: RowData[]
  decisions: RowData[]
  nodes: RowData[]
  pageBindings: RowData[]
  pageNodes: RowData[]
  project: RowData
  reqSources: RowData[]
  requirementDrafts: RowData[]
  requirements: RowData[]
  structureBindings: RowData[]
  structureNodes: RowData[]
}

type RuleCheck = (snapshot: PreflightSnapshot, ranAt: string) => PreflightItem

const RULE_LABELS: Record<PreflightRuleId, string> = {
  'req-binding': '每个需求合同都有前后端引用',
  'struct-binding': '每个结构对象绑定需求合同',
  'api-referenced': '所有 API 都被动线引用',
  'request-signature': '动线请求签名与 04 一致',
  'no-orphan-rule': '无悬挂规则',
  'acceptance-covers-frame': '验收清单覆盖所有 frame',
  'no-conflict': '所有矛盾已消解',
}

const RULES: Array<{ id: PreflightRuleId; check: RuleCheck }> = [
  { id: 'req-binding', check: checkReqBinding },
  { id: 'struct-binding', check: checkStructBinding },
  { id: 'api-referenced', check: checkApiReferenced },
  { id: 'request-signature', check: checkRequestSignature },
  { id: 'no-orphan-rule', check: checkNoOrphanRule },
  { id: 'acceptance-covers-frame', check: checkAcceptanceCoversFrame },
  { id: 'no-conflict', check: checkNoConflict },
]

export function runPreflight(projectId: string): PreflightReport {
  const snapshot = collectPreflightSnapshot(projectId)
  const ranAt = new Date().toISOString()
  const items = RULES.map(({ check }) => check(snapshot, ranAt))
  persistPreflight(projectId, items, ranAt)
  const blockers = items.flatMap((item) => item.details)
  return {
    projectId,
    ranAt,
    passed: items.every((item) => item.passed),
    items,
    blockers,
  }
}

export function checkStage(projectId: string, stageId: string): PreflightStageCheckReport {
  const snapshot = collectPreflightSnapshot(projectId)
  const blockers = stageBlockers(snapshot, stageId)
  return {
    projectId,
    stageId,
    status: blockers.length > 0 ? 'blockers' : 'ok',
    blockers,
    warnings: [],
  }
}

function collectPreflightSnapshot(projectId: string): PreflightSnapshot {
  const repos = getRepositories()
  const project = repos.projects.get(projectId)
  if (!project) {
    throw new Error(`Project not found: ${projectId}`)
  }

  const requirements = repos.requirements.list({ project_id: projectId })
  const reqIds = new Set(requirements.map((row) => String(row.id)))
  const structureNodes = repos.structure_nodes.list({ project_id: projectId })
  const structureNodeIds = new Set(structureNodes.map((row) => String(row.id)))
  const pageNodes = repos.page_nodes.list({ project_id: projectId })
  const pageNodeIds = new Set(pageNodes.map((row) => String(row.id)))

  return {
    acceptanceItems: repos.acceptance_items
      .list()
      .filter((row) => row.req_id && reqIds.has(String(row.req_id))),
    anchors: repos.anchors.list({ project_id: projectId }),
    briefs: repos.briefs.list({ project_id: projectId }),
    decisions: repos.decisions.list({ project_id: projectId }),
    nodes: repos.nodes.list({ project_id: projectId }),
    pageBindings: repos.page_req_bindings
      .list()
      .filter((row) => pageNodeIds.has(String(row.page_node_id))),
    pageNodes,
    project,
    reqSources: repos.req_sources.list().filter((row) => reqIds.has(String(row.req_id))),
    requirementDrafts: repos.requirement_drafts.list({ project_id: projectId }),
    requirements,
    structureBindings: repos.structure_req_bindings
      .list()
      .filter((row) => structureNodeIds.has(String(row.structure_node_id))),
    structureNodes,
  }
}

function persistPreflight(projectId: string, items: PreflightItem[], ranAt: string): void {
  const repos = getRepositories()
  for (const item of items) {
    repos.preflight_results.upsert({
      id: `PF_${projectId}_${item.id}`,
      project_id: projectId,
      rule_id: item.id,
      passed: item.passed ? 1 : 0,
      passed_n: item.passed_n,
      total: item.total,
      details: stableStringify({
        failures: item.details,
        label: item.label,
      }),
      ran_at: ranAt,
    })
  }
}

function checkReqBinding(snapshot: PreflightSnapshot, ranAt: string): PreflightItem {
  const structureByReq = groupSet(snapshot.structureBindings, 'req_id', 'structure_node_id')
  const pageByReq = groupSet(snapshot.pageBindings, 'req_id', 'page_node_id')
  const details = snapshot.requirements.flatMap((req) => {
    const reqId = String(req.id)
    const missing: string[] = []
    if (!structureByReq.get(reqId)?.size) {
      missing.push('后端结构')
    }
    if (!pageByReq.get(reqId)?.size) {
      missing.push('前端动线')
    }
    return missing.length
      ? [
          detail(
            'req-binding',
            String(req.title ?? reqId),
            `${reqId} 缺少${missing.join('与')}引用。`,
            '/decide',
            reqId,
          ),
        ]
      : []
  })
  return item('req-binding', snapshot.requirements.length, details, ranAt)
}

function checkStructBinding(snapshot: PreflightSnapshot, ranAt: string): PreflightItem {
  const bound = new Set(snapshot.structureBindings.map((row) => String(row.structure_node_id)))
  const details = snapshot.structureNodes
    .filter((node) => !bound.has(String(node.id)))
    .map((node) =>
      detail(
        'struct-binding',
        String(node.title ?? node.id),
        `${String(node.title ?? node.id)} 未绑定任何需求合同。`,
        '/architect',
        String(node.id),
      ),
    )
  return item('struct-binding', snapshot.structureNodes.length, details, ranAt)
}

function checkApiReferenced(snapshot: PreflightSnapshot, ranAt: string): PreflightItem {
  const requestNodes = requestPageNodes(snapshot)
  const details = apiNodes(snapshot)
    .filter((api) => !requestNodes.some((page) => referencesApi(page, api)))
    .map((api) =>
      detail(
        'api-referenced',
        String(api.title ?? api.id),
        `${String(api.title ?? api.id)} 没有出现在 request 动线节点中。`,
        '/storyboard',
        String(api.id),
      ),
    )
  return item('api-referenced', apiNodes(snapshot).length, details, ranAt)
}

function checkRequestSignature(snapshot: PreflightSnapshot, ranAt: string): PreflightItem {
  const apis = apiNodes(snapshot)
  const details = requestPageNodes(snapshot)
    .filter((page) => !apis.some((api) => referencesApi(page, api)))
    .map((page) =>
      detail(
        'request-signature',
        String(page.title ?? page.id),
        `${String(page.title ?? page.id)} 的 caption 未匹配 04 的 API 签名。`,
        '/storyboard',
        String(page.id),
      ),
    )
  return item('request-signature', requestPageNodes(snapshot).length, details, ranAt, {
    passWhenEmpty: true,
  })
}

function checkNoOrphanRule(snapshot: PreflightSnapshot, ranAt: string): PreflightItem {
  const bound = new Set(snapshot.structureBindings.map((row) => String(row.structure_node_id)))
  const ruleNodes = snapshot.structureNodes.filter((node) => node.kind === 'rule')
  const details = ruleNodes
    .filter((node) => !bound.has(String(node.id)) || !hasRulePredicate(node))
    .map((node) =>
      detail(
        'no-orphan-rule',
        String(node.title ?? node.id),
        `${String(node.title ?? node.id)} 缺少需求绑定或 when/then 条件描述。`,
        '/architect',
        String(node.id),
      ),
    )
  return item('no-orphan-rule', ruleNodes.length, details, ranAt, { passWhenEmpty: true })
}

function checkAcceptanceCoversFrame(
  snapshot: PreflightSnapshot,
  ranAt: string,
): PreflightItem {
  const reqsWithAcceptance = new Set(
    snapshot.acceptanceItems
      .map((row) => row.req_id)
      .filter((reqId): reqId is string => typeof reqId === 'string' && reqId.length > 0),
  )
  const reqsByPage = groupSet(snapshot.pageBindings, 'page_node_id', 'req_id')
  const details = snapshot.pageNodes
    .filter((page) => {
      const reqIds = [...(reqsByPage.get(String(page.id)) ?? new Set<string>())]
      return reqIds.length === 0 || !reqIds.some((reqId) => reqsWithAcceptance.has(reqId))
    })
    .map((page) =>
      detail(
        'acceptance-covers-frame',
        String(page.title ?? page.id),
        `${String(page.title ?? page.id)} 没有被验收清单覆盖。`,
        '/storyboard',
        String(page.id),
      ),
    )
  return item('acceptance-covers-frame', snapshot.pageNodes.length, details, ranAt)
}

function checkNoConflict(snapshot: PreflightSnapshot, ranAt: string): PreflightItem {
  const decisionText = normalize(snapshot.decisions.map(textOf).join(' '))
  const ngNodes = snapshot.nodes.filter((node) => node.kind === 'ng')
  const details = ngNodes
    .filter((node) => {
      const state = String(node.state ?? '')
      if (['accepted', 'resolved', 'ready', 'done'].includes(state)) {
        return false
      }
      const token = normalize(`${String(node.title ?? '')} ${businessId(node)}`)
      return token.length > 0 && !decisionText.includes(token)
    })
    .map((node) =>
      detail(
        'no-conflict',
        String(node.title ?? node.id),
        `${String(node.title ?? node.id)} 尚未在 03 决策中消解。`,
        '/brainstorm',
        String(node.id),
      ),
    )
  return item('no-conflict', ngNodes.length, details, ranAt, { passWhenEmpty: true })
}

function stageBlockers(snapshot: PreflightSnapshot, stageId: string): PreflightDetail[] {
  if (stageId === 'frame') {
    return [
      snapshot.briefs.some((brief) => Number(brief.word_count ?? 0) >= 50)
        ? null
        : detail('req-binding', '01 输入不足', '01 brief 至少需要 50 字。', '/frame'),
      snapshot.anchors.some((anchor) => anchor.kind === 'BIG_GOAL')
        ? null
        : detail('req-binding', '01 缺少大目标', '请至少抽取 1 个 BIG_GOAL 锚点。', '/frame'),
    ].filter((entry): entry is PreflightDetail => Boolean(entry))
  }

  if (stageId === 'brainstorm') {
    return snapshot.nodes.some((node) => node.kind === 'demand')
      ? []
      : [detail('req-binding', '02 缺少需求候选', '02 至少需要 1 个 demand 节点。', '/brainstorm')]
  }

  if (stageId === 'decide') {
    return snapshot.requirements.some((req) => req.state === 'ready')
      ? []
      : [detail('req-binding', '03 缺少 ready 需求', '至少需要 1 条 ready 需求。', '/decide')]
  }

  if (stageId === 'architect') {
    if (snapshot.structureNodes.length === 0) {
      return [
        detail('struct-binding', '04 缺少结构对象', '请先生成或新增结构对象。', '/architect'),
      ]
    }
    return checkStructBinding(snapshot, new Date().toISOString()).details
  }

  if (stageId === 'storyboard') {
    if (snapshot.pageNodes.length === 0) {
      return [
        detail(
          'acceptance-covers-frame',
          '05 缺少页面动线',
          '请先生成或新增页面动线节点。',
          '/storyboard',
        ),
      ]
    }
    const apiDetails = checkApiReferenced(snapshot, new Date().toISOString()).details
    const pageBindingDetails = pageBindingBlockers(snapshot)
    return [...apiDetails, ...pageBindingDetails]
  }

  if (stageId === 'ship') {
    return RULES.flatMap(({ check }) => check(snapshot, new Date().toISOString()).details)
  }

  return []
}

function pageBindingBlockers(snapshot: PreflightSnapshot): PreflightDetail[] {
  const boundPages = new Set(snapshot.pageBindings.map((row) => String(row.page_node_id)))
  return snapshot.pageNodes
    .filter((page) => !boundPages.has(String(page.id)))
    .map((page) =>
      detail(
        'req-binding',
        String(page.title ?? page.id),
        `${String(page.title ?? page.id)} 未绑定需求合同。`,
        '/storyboard',
        String(page.id),
      ),
    )
}

function item(
  id: PreflightRuleId,
  total: number,
  details: PreflightDetail[],
  ranAt: string,
  options: { passWhenEmpty?: boolean } = {},
): PreflightItem {
  const passedN = Math.max(total - details.length, 0)
  const passed = total === 0 ? options.passWhenEmpty === true : details.length === 0
  return {
    id,
    label: RULE_LABELS[id],
    passed,
    passed_n: passedN,
    total,
    details,
    ran_at: ranAt,
  }
}

function detail(
  id: PreflightRuleId,
  title: string,
  message: string,
  route: string,
  targetId?: string,
): PreflightDetail {
  return {
    id,
    message,
    route,
    severity: 'blocker',
    targetId,
    title,
  }
}

function groupSet(rows: RowData[], keyField: string, valueField: string): Map<string, Set<string>> {
  const grouped = new Map<string, Set<string>>()
  for (const row of rows) {
    const key = String(row[keyField] ?? '')
    const value = String(row[valueField] ?? '')
    if (!key || !value) {
      continue
    }
    grouped.set(key, grouped.get(key) ?? new Set<string>())
    grouped.get(key)?.add(value)
  }
  return grouped
}

function apiNodes(snapshot: PreflightSnapshot): RowData[] {
  return snapshot.structureNodes.filter((node) => node.kind === 'api')
}

function requestPageNodes(snapshot: PreflightSnapshot): RowData[] {
  return snapshot.pageNodes.filter((node) => node.kind === 'request')
}

function referencesApi(page: RowData, api: RowData): boolean {
  const haystack = normalize(textOf(page))
  return apiCandidates(api).some((candidate) => haystack.includes(normalize(candidate)))
}

function apiCandidates(api: RowData): string[] {
  const title = String(api.title ?? '')
  const route = title.match(/(?:GET|POST|PUT|PATCH|DELETE)\s+\S+/i)?.[0]
  return [title, route ?? ''].filter((candidate) => candidate.length > 0)
}

function hasRulePredicate(node: RowData): boolean {
  return /when|then|except|if|条件|状态|规则|豁免|收取/.test(normalize(textOf(node)))
}

function textOf(row: RowData): string {
  return [
    row.title,
    row.body,
    row.description,
    row.caption,
    row.fields,
    row.meta,
    businessId(row),
  ]
    .filter(Boolean)
    .map(String)
    .join(' ')
}

function businessId(row: RowData): string {
  const meta = parseJson(String(row.meta ?? row.extra ?? row.fields ?? '{}'))
  return typeof meta.businessId === 'string' ? meta.businessId : ''
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim()
}
