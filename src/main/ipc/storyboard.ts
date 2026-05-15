import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type {
  FlowEdgeRow,
  PageNodeRow,
  PageReqBindingRow,
  StoryboardGraph,
  StoryboardSelectPageInput,
  StoryboardUpsertEdgeInput,
  StoryboardUpsertNodeInput,
} from '../../shared/types/storyboard'
import { getRepositories } from '../db/bootstrap'
import type { RowData } from '../db/repos/base'
import { registerIpcHandler } from './register'

interface SeedPageNode {
  id: string
  title: string
  kind: string
  x: number
  y: number
  caption: string
  meta: string
  req: string
  contract: string
  miniKind?: string
  selected?: boolean
}

interface SeedFlowEdge {
  id: string
  from: string
  to: string
  label: string
  result: string
  lane: string
  path: string
}

const graphInputSchema = z.object({
  projectId: z.string().min(1),
})

const nodeSchema = z.object({
  projectId: z.string().min(1),
  node: z
    .object({
      id: z.string().min(1),
      kind: z.string().min(1),
      title: z.string().min(1),
      caption: z.string().nullable().optional(),
      meta: z.string().nullable().optional(),
      pos_x: z.number().int().optional(),
      pos_y: z.number().int().optional(),
      mini_ui: z.string().nullable().optional(),
      selected: z.union([z.literal(0), z.literal(1)]).optional(),
    })
    .passthrough(),
  bindings: z
    .array(
      z.object({
        page_node_id: z.string().min(1),
        req_id: z.string().min(1),
        contract: z.string().nullable().default(null),
      }),
    )
    .optional(),
})

const edgeSchema = z.object({
  projectId: z.string().min(1),
  edge: z
    .object({
      id: z.string().min(1),
      from_node: z.string().min(1),
      to_node: z.string().min(1),
      label: z.string().nullable().optional(),
      result: z.string().nullable().optional(),
      lane: z.string().nullable().optional(),
      path_d: z.string().nullable().optional(),
    })
    .passthrough(),
})

const selectPageSchema = z.object({
  projectId: z.string().min(1),
  pageNodeId: z.string().nullable(),
})

export function registerStoryboardHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.storyboard.listGraph, graphInputSchema, ({ projectId }) =>
    listStoryboardGraph(projectId),
  )
  registerIpcHandler(IPC_CHANNELS.storyboard.upsertNode, nodeSchema, (input) => upsertNode(input))
  registerIpcHandler(IPC_CHANNELS.storyboard.upsertEdge, edgeSchema, (input) => upsertEdge(input))
  registerIpcHandler(IPC_CHANNELS.storyboard.selectPage, selectPageSchema, (input) =>
    selectPage(input),
  )
}

export function listStoryboardGraph(projectId: string): StoryboardGraph {
  ensureStoryboardSeed(projectId)
  return readGraph(projectId)
}

export function upsertNode(input: StoryboardUpsertNodeInput): StoryboardGraph {
  const repos = getRepositories()
  const now = new Date().toISOString()
  const existing = repos.page_nodes.get(input.node.id) as RowData | null
  repos.page_nodes.upsert({
    id: input.node.id,
    project_id: input.projectId,
    kind: input.node.kind,
    title: input.node.title,
    caption: input.node.caption ?? existing?.caption ?? null,
    meta: input.node.meta ?? existing?.meta ?? null,
    pos_x: input.node.pos_x ?? Number(existing?.pos_x ?? 28),
    pos_y: input.node.pos_y ?? Number(existing?.pos_y ?? 148),
    mini_ui: input.node.mini_ui ?? existing?.mini_ui ?? null,
    selected: input.node.selected ?? Number(existing?.selected ?? 0),
    created_at: String(existing?.created_at ?? now),
    updated_at: now,
    version: Number(existing?.version ?? 1),
    deleted_at: null,
  })

  for (const binding of input.bindings ?? []) {
    repos.page_req_bindings.upsert(binding as unknown as RowData)
  }

  return readGraph(input.projectId)
}

export function upsertEdge(input: StoryboardUpsertEdgeInput): StoryboardGraph {
  const repos = getRepositories()
  const now = new Date().toISOString()
  const existing = repos.flow_edges.get(input.edge.id) as RowData | null
  repos.flow_edges.upsert({
    id: input.edge.id,
    project_id: input.projectId,
    from_node: input.edge.from_node,
    to_node: input.edge.to_node,
    label: input.edge.label ?? existing?.label ?? null,
    result: input.edge.result ?? existing?.result ?? null,
    lane: input.edge.lane ?? existing?.lane ?? null,
    path_d: input.edge.path_d ?? existing?.path_d ?? null,
    created_at: String(existing?.created_at ?? now),
    updated_at: now,
    deleted_at: null,
  })
  return readGraph(input.projectId)
}

export function selectPage(input: StoryboardSelectPageInput): StoryboardGraph {
  const repos = getRepositories()
  for (const node of repos.page_nodes.list({ project_id: input.projectId }) as RowData[]) {
    repos.page_nodes.update(String(node.id), {
      selected: input.pageNodeId === node.id ? 1 : 0,
      updated_at: new Date().toISOString(),
    })
  }
  return readGraph(input.projectId)
}

export function ensureStoryboardSeed(projectId: string): void {
  if (!shouldUsePrototypeSeed(projectId)) {
    return
  }
  const repos = getRepositories()
  const now = new Date().toISOString()
  const existingNodes = repos.page_nodes.list({ project_id: projectId }) as RowData[]
  const byBusinessId = new Map(
    existingNodes.map((node) => [readBusinessId(node, projectId), node] as const),
  )
  const hasSelected = existingNodes.some((node) => Number(node.selected) === 1)
  const requirementIds = new Set(
    (repos.requirements.list({ project_id: projectId }) as RowData[]).map((req) =>
      String(req.id),
    ),
  )

  for (const seed of FLOW_NODES) {
    const id = nodeDbId(projectId, seed.id)
    const existing = (repos.page_nodes.get(id) as RowData | null) ?? byBusinessId.get(seed.id)
    const meta = mergeMetaPayload(String(existing?.meta ?? ''), seed)
    repos.page_nodes.upsert({
      id,
      project_id: projectId,
      kind: String(existing?.kind ?? seed.kind),
      title: String(existing?.title ?? seed.title),
      caption: String(existing?.caption ?? seed.caption),
      meta,
      pos_x: Number(existing?.pos_x ?? seed.x),
      pos_y: Number(existing?.pos_y ?? seed.y),
      mini_ui: String(existing?.mini_ui ?? seed.miniKind ?? ''),
      selected: Number(existing?.selected ?? (!hasSelected && seed.selected ? 1 : 0)),
      created_at: String(existing?.created_at ?? now),
      updated_at: now,
      version: Number(existing?.version ?? 1),
      deleted_at: null,
    })

    if (requirementIds.has(seed.req)) {
      repos.page_req_bindings.upsert({
        page_node_id: id,
        req_id: seed.req,
        contract: seed.contract,
      })
    }
  }

  for (const seed of FLOW_EDGES) {
    const id = edgeDbId(projectId, seed.id)
    const existing = repos.flow_edges.get(id) as RowData | null
    repos.flow_edges.upsert({
      id,
      project_id: projectId,
      from_node: nodeDbId(projectId, seed.from),
      to_node: nodeDbId(projectId, seed.to),
      label: String(existing?.label ?? seed.label),
      result: String(existing?.result ?? seed.result),
      lane: String(existing?.lane ?? seed.lane),
      path_d: String(existing?.path_d ?? seed.path),
      created_at: String(existing?.created_at ?? now),
      updated_at: now,
      deleted_at: null,
    })
  }
}

function shouldUsePrototypeSeed(projectId: string): boolean {
  const project = getRepositories().projects.get(projectId) as RowData | null
  return Number(project?.is_seed ?? 0) === 1
}

function readGraph(projectId: string): StoryboardGraph {
  const repos = getRepositories()
  const nodes = repos.page_nodes.list({ project_id: projectId }) as unknown as PageNodeRow[]
  const edges = repos.flow_edges.list({ project_id: projectId }) as unknown as FlowEdgeRow[]
  const nodeIds = new Set(nodes.map((node) => node.id))
  const bindings = (repos.page_req_bindings.list() as unknown as PageReqBindingRow[]).filter(
    (binding) => nodeIds.has(binding.page_node_id),
  )

  return {
    nodes,
    edges,
    bindings,
    requirements: readRequirementAnchors(projectId, nodes, bindings),
    structureApis: readStructureApis(projectId),
  }
}

function readRequirementAnchors(
  projectId: string,
  nodes: PageNodeRow[],
  bindings: PageReqBindingRow[],
) {
  const repos = getRepositories()
  const nodeById = new Map(nodes.map((node) => [node.id, node]))
  return (repos.requirements.list({ project_id: projectId }) as RowData[]).map((req) => {
    const reqId = String(req.id)
    const reqBindings = bindings.filter((binding) => binding.req_id === reqId)
    const contracts = unique(reqBindings.map((binding) => binding.contract ?? '').filter(Boolean))
    const pagePath = reqBindings
      .map((binding) => nodeById.get(binding.page_node_id))
      .filter((node): node is PageNodeRow => Boolean(node))
      .sort((left, right) => left.pos_x - right.pos_x || left.pos_y - right.pos_y)
      .map((node) => readBusinessId(node as unknown as RowData, projectId))
    return {
      id: reqId,
      title: String(req.title),
      from: contracts.length ? `03 · ${contracts.join(' / ')}` : '03 · 未绑定决策',
      binds: pagePath.length ? pagePath.join(' → ') : '尚未绑定页面',
    }
  })
}

function readStructureApis(projectId: string): string[] {
  const repos = getRepositories()
  return (repos.structure_nodes.list({ project_id: projectId }) as RowData[])
    .filter((node) => node.kind === 'api')
    .map((node) => String(node.title))
}

function mergeMetaPayload(raw: string, seed: SeedPageNode): string {
  const parsed = parseMeta(raw)
  return JSON.stringify({
    ...parsed,
    businessId: seed.id,
    displayMeta: typeof parsed.displayMeta === 'string' ? parsed.displayMeta : seed.meta,
    contract: typeof parsed.contract === 'string' ? parsed.contract : seed.contract,
    miniKind: typeof parsed.miniKind === 'string' ? parsed.miniKind : seed.miniKind ?? '',
    type: typeof parsed.type === 'string' ? parsed.type : typeForKind(seed.kind),
  })
}

function parseMeta(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

function readBusinessId(node: RowData, projectId: string): string {
  const meta = parseMeta(String(node.meta ?? ''))
  return typeof meta.businessId === 'string'
    ? meta.businessId
    : String(node.id).replace(`SB_${projectId}_`, '')
}

function typeForKind(kind: string): string {
  if (kind === 'page') {
    return '页面'
  }
  if (kind === 'branch') {
    return '条件态'
  }
  if (kind === 'request') {
    return '请求'
  }
  if (kind === 'condition') {
    return '条件'
  }
  if (kind === 'state') {
    return '状态'
  }
  return '动作'
}

function nodeDbId(projectId: string, id: string): string {
  return `SB_${projectId}_${id}`
}

function edgeDbId(projectId: string, id: string): string {
  return `SB_FE_${projectId}_${id}`
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

const FLOW_NODES: SeedPageNode[] = [
  {
    id: 'P1',
    title: '订单详情页',
    kind: 'page',
    x: 28,
    y: 148,
    caption: '入口页面',
    meta: '露出「取消订单」',
    req: 'REQ-1',
    contract: 'D1 入口',
    miniKind: 'order-detail',
  },
  {
    id: 'A1',
    title: '点击取消订单',
    kind: 'action',
    x: 226,
    y: 172,
    caption: '打开规则弹层',
    meta: 'button tap',
    req: 'REQ-1',
    contract: 'D3 触发',
  },
  {
    id: 'R1',
    title: '预览罚金请求',
    kind: 'request',
    x: 408,
    y: 72,
    caption: 'POST /orders/:id/cancel-preview',
    meta: 'loading preview',
    req: 'REQ-1',
    contract: 'D3 · API',
  },
  {
    id: 'C1',
    title: '是否可取消',
    kind: 'condition',
    x: 408,
    y: 226,
    caption: 'merchant.locked?',
    meta: '条件分支',
    req: 'REQ-2',
    contract: 'C1 / C2',
  },
  {
    id: 'P2',
    title: '取消规则页',
    kind: 'page',
    x: 594,
    y: 112,
    caption: '展示费用与确认按钮',
    meta: '已选中',
    req: 'REQ-1',
    contract: 'D3 展示',
    miniKind: 'cancel-rule',
    selected: true,
  },
  {
    id: 'P2B',
    title: '不可取消态',
    kind: 'branch',
    x: 594,
    y: 312,
    caption: '禁用按钮 + 客服入口',
    meta: '锁单分支',
    req: 'REQ-2',
    contract: 'C1 例外',
    miniKind: 'blocked',
  },
  {
    id: 'A2',
    title: '点击仍要取消',
    kind: 'action',
    x: 780,
    y: 142,
    caption: '按钮锁定',
    meta: 'prevent double submit',
    req: 'REQ-1',
    contract: 'D1 确认',
  },
  {
    id: 'R2',
    title: '提交取消请求',
    kind: 'request',
    x: 780,
    y: 276,
    caption: 'POST /orders/:id/cancel',
    meta: 'request.inflight',
    req: 'REQ-1',
    contract: 'D1 · API',
  },
  {
    id: 'S1',
    title: '处理中态',
    kind: 'state',
    x: 596,
    y: 472,
    caption: '不可重复提交',
    meta: 'cancel.status = pending',
    req: 'REQ-1',
    contract: 'D1 状态',
    miniKind: 'submitting',
  },
  {
    id: 'C2',
    title: '请求结果',
    kind: 'condition',
    x: 780,
    y: 472,
    caption: 'success / failure',
    meta: '响应分支',
    req: 'REQ-2',
    contract: 'D2 / C2',
  },
  {
    id: 'P3',
    title: '取消成功页',
    kind: 'page',
    x: 930,
    y: 364,
    caption: '退款与罚金同步',
    meta: 'order.cancelled',
    req: 'REQ-3',
    contract: 'D4 审计',
    miniKind: 'success',
  },
  {
    id: 'E1',
    title: '失败回落',
    kind: 'state',
    x: 930,
    y: 520,
    caption: '停留规则页',
    meta: 'inline error',
    req: 'REQ-2',
    contract: '误伤回落',
  },
]

const FLOW_EDGES: SeedFlowEdge[] = [
  {
    id: 'E1',
    from: 'P1',
    to: 'A1',
    label: 'tap',
    result: '打开弹层',
    lane: 'action',
    path: 'M176 226 C194 226 206 210 226 210',
  },
  {
    id: 'E2',
    from: 'A1',
    to: 'R1',
    label: 'preview',
    result: '发起请求',
    lane: 'request',
    path: 'M352 210 C388 190 382 116 408 116',
  },
  {
    id: 'E3',
    from: 'A1',
    to: 'C1',
    label: 'resolve',
    result: '进入判断',
    lane: 'condition',
    path: 'M352 210 C386 226 386 266 408 266',
  },
  {
    id: 'E4',
    from: 'C1',
    to: 'P2',
    label: '可取消',
    result: '加载规则页',
    lane: 'state',
    path: 'M534 266 C558 252 566 198 594 188',
  },
  {
    id: 'E5',
    from: 'C1',
    to: 'P2B',
    label: '锁单',
    result: '切禁用态',
    lane: 'condition',
    path: 'M534 266 C560 284 566 358 594 366',
  },
  {
    id: 'E6',
    from: 'P2',
    to: 'A2',
    label: 'confirm',
    result: '锁按钮',
    lane: 'action',
    path: 'M744 188 C760 188 764 180 780 180',
  },
  {
    id: 'E7',
    from: 'A2',
    to: 'R2',
    label: 'submit',
    result: 'POST',
    lane: 'request',
    path: 'M843 218 C843 238 843 258 843 276',
  },
  {
    id: 'E8',
    from: 'R2',
    to: 'S1',
    label: 'pending',
    result: '处理中',
    lane: 'state',
    path: 'M780 314 C726 350 734 496 734 510',
  },
  {
    id: 'E9',
    from: 'S1',
    to: 'C2',
    label: 'response',
    result: '分流',
    lane: 'condition',
    path: 'M734 510 C752 510 762 510 780 510',
  },
  {
    id: 'E10',
    from: 'C2',
    to: 'P3',
    label: '200',
    result: '成功页',
    lane: 'state',
    path: 'M906 510 C928 492 918 430 930 420',
  },
  {
    id: 'E11',
    from: 'C2',
    to: 'E1',
    label: '4xx/5xx',
    result: 'inline error',
    lane: 'condition',
    path: 'M906 510 C922 524 922 552 930 558',
  },
  {
    id: 'E12',
    from: 'E1',
    to: 'P2',
    label: 'retry',
    result: '回 P2',
    lane: 'condition',
    path: 'M930 558 C820 624 622 604 672 428',
  },
]
