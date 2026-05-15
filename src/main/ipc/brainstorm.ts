import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type {
  BrainstormDeleteEdgeInput,
  BrainstormDeleteNodeInput,
  BrainstormEdgeRow,
  BrainstormGenerateOutputsOutput,
  BrainstormGraph,
  BrainstormNodeRow,
  BrainstormUpsertEdgeInput,
  BrainstormUpsertNodeInput,
} from '../../shared/types/brainstorm'
import { richTextToPlainText } from '../../shared/rich-text'
import { getMainDatabase, getRepositories } from '../db/bootstrap'
import type { RowData } from '../db/repos/base'
import { registerIpcHandler } from './register'

interface SeedNode {
  id: string
  col: string
  y: number
  h: number
  kind: string
  state?: string
  title: string
  body: string
}

interface SeedEdge {
  from: string
  to: string
  w: number
  tone: string
}

const graphInputSchema = z.object({
  projectId: z.string().min(1),
})

const nodeSchema = z.object({
  projectId: z.string().min(1),
  node: z
    .object({
      id: z.string().min(1),
      col: z.string().min(1),
      kind: z.string().min(1),
      state: z.string().nullable().optional(),
      title: z.string().min(1),
      body: z.string().nullable().optional(),
      pos_y: z.number().int().optional(),
      height: z.number().int().optional(),
      extra: z.string().optional(),
    })
    .passthrough(),
})

const edgeSchema = z.object({
  projectId: z.string().min(1),
  edge: z
    .object({
      id: z.string().min(1),
      from_node: z.string().min(1),
      to_node: z.string().min(1),
      weight: z.number().int().optional(),
      tone: z.string().nullable().optional(),
    })
    .passthrough(),
})

const deleteNodeSchema = z.object({
  projectId: z.string().min(1),
  nodeId: z.string().min(1),
})

const deleteEdgeSchema = z.object({
  projectId: z.string().min(1),
  edgeId: z.string().min(1),
})

export function registerBrainstormHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.brainstorm.listGraph, graphInputSchema, ({ projectId }) =>
    listGraph(projectId),
  )

  registerIpcHandler(IPC_CHANNELS.brainstorm.upsertNode, nodeSchema, (input) => upsertNode(input))

  registerIpcHandler(IPC_CHANNELS.brainstorm.upsertEdge, edgeSchema, (input) => upsertEdge(input))

  registerIpcHandler(IPC_CHANNELS.brainstorm.deleteNode, deleteNodeSchema, (input) =>
    deleteNode(input),
  )

  registerIpcHandler(IPC_CHANNELS.brainstorm.deleteEdge, deleteEdgeSchema, (input) =>
    deleteEdge(input),
  )

  registerIpcHandler(IPC_CHANNELS.brainstorm.generateOutputs, graphInputSchema, ({ projectId }) =>
    generateOutputs(projectId),
  )
}

export function listGraph(projectId: string): BrainstormGraph {
  ensureBrainstormSeed(projectId)
  return readGraph(projectId)
}

export function upsertNode(input: BrainstormUpsertNodeInput): BrainstormGraph {
  const repos = getRepositories()
  const now = new Date().toISOString()
  const existing = repos.nodes.get(input.node.id) as RowData | null
  repos.nodes.upsert({
    id: input.node.id,
    project_id: input.projectId,
    col: input.node.col,
    kind: input.node.kind,
    state: input.node.state ?? null,
    title: input.node.title,
    body: input.node.body ?? null,
    pos_y: input.node.pos_y ?? Number(existing?.pos_y ?? 120),
    height: input.node.height ?? Number(existing?.height ?? 72),
    extra: input.node.extra ?? String(existing?.extra ?? '{}'),
    created_at: String(existing?.created_at ?? now),
    updated_at: now,
    version: Number(existing?.version ?? 1),
    deleted_at: null,
  })
  return readGraph(input.projectId)
}

export function upsertEdge(input: BrainstormUpsertEdgeInput): BrainstormGraph {
  const repos = getRepositories()
  const now = new Date().toISOString()
  const existing = repos.edges.get(input.edge.id) as RowData | null
  repos.edges.upsert({
    id: input.edge.id,
    project_id: input.projectId,
    from_node: input.edge.from_node,
    to_node: input.edge.to_node,
    weight: input.edge.weight ?? Number(existing?.weight ?? 5),
    tone: input.edge.tone ?? String(existing?.tone ?? 'material'),
    created_at: String(existing?.created_at ?? now),
    updated_at: now,
    deleted_at: null,
  })
  return readGraph(input.projectId)
}

export function deleteNode(input: BrainstormDeleteNodeInput): BrainstormGraph {
  const repos = getRepositories()
  const connectedEdges = repos.edges.list({ project_id: input.projectId }) as RowData[]
  for (const edge of connectedEdges) {
    if (edge.from_node === input.nodeId || edge.to_node === input.nodeId) {
      repos.edges.softDelete(String(edge.id))
    }
  }
  repos.nodes.softDelete(input.nodeId)
  return readGraph(input.projectId)
}

export function deleteEdge(input: BrainstormDeleteEdgeInput): BrainstormGraph {
  getRepositories().edges.softDelete(input.edgeId)
  return readGraph(input.projectId)
}

export function generateOutputs(projectId: string): BrainstormGenerateOutputsOutput {
  ensureBrainstormSeed(projectId)
  const prototypeProject = shouldUsePrototypeSeed(projectId)
  const graph = readGraph(projectId)
  const nodesByBusinessId = new Map(graph.nodes.map((node) => [readNodeBusinessId(node), node]))
  const demandNodes = graph.nodes
    .filter((node) => node.col === 'demand')
    .sort((left, right) => left.pos_y - right.pos_y)

  return {
    tree: prototypeProject ? OUTPUT_TREE : [],
    requirements: demandNodes.map((node) => ({
      id: readNodeBusinessId(node),
      sourceNode: node.id,
      title: node.title,
      state: node.state ?? 'draft',
      sources: sourcesForDemand(readNodeBusinessId(node), nodesByBusinessId),
      body: richTextToPlainText(node.body),
    })),
    pack: {
      requirements: demandNodes.length,
      kr: graph.nodes.filter((node) => node.kind === 'kr').length + (prototypeProject ? 3 : 0),
      ng: graph.nodes.filter((node) => node.kind === 'ng').length + (prototypeProject ? 4 : 0),
      pending: graph.nodes.filter((node) => node.state === 'explore').length,
      roots: prototypeProject ? OUTPUT_TREE.length : 0,
      objectives: prototypeProject ? countObjectives(OUTPUT_TREE) : 0,
    },
  }
}

export function ensureBrainstormSeed(projectId: string): void {
  if (!shouldUsePrototypeSeed(projectId)) {
    return
  }
  const repos = getRepositories()
  const now = new Date().toISOString()
  const current = listProjectRowsIncludingDeleted('nodes', projectId)
  const currentEdges = listProjectRowsIncludingDeleted('edges', projectId)
  const nodeById = new Map(current.map((node) => [String(node.id), node] as const))
  const edgeById = new Map(currentEdges.map((edge) => [String(edge.id), edge] as const))
  const byBusinessId = new Map(
    current.map((node) => [readBusinessId(node, projectId), node] as const),
  )
  const activeSeedNodeIds = new Set<string>()

  for (const seed of BS_SEED_NODES) {
    const dbId = nodeDbId(projectId, seed.id)
    const existing = nodeById.get(dbId) ?? byBusinessId.get(seed.id)
    if (existing?.deleted_at) {
      continue
    }
    repos.nodes.upsert({
      id: dbId,
      project_id: projectId,
      col: String(existing?.col ?? seed.col),
      kind: String(existing?.kind ?? seed.kind),
      state: existing ? (existing.state as string | null) : seed.state ?? null,
      title: String(existing?.title ?? seed.title),
      body: String(existing?.body ?? seed.body),
      pos_y: Number(existing?.pos_y ?? seed.y),
      height: Number(existing?.height ?? seed.h),
      extra: String(existing?.extra ?? JSON.stringify({ businessId: seed.id })),
      created_at: String(existing?.created_at ?? now),
      updated_at: now,
      version: Number(existing?.version ?? 1),
      deleted_at: null,
    })
    activeSeedNodeIds.add(dbId)
  }

  for (const seed of BS_SEED_EDGES) {
    const id = edgeDbId(projectId, seed.from, seed.to)
    const existing = edgeById.get(id)
    if (
      existing?.deleted_at ||
      !activeSeedNodeIds.has(nodeDbId(projectId, seed.from)) ||
      !activeSeedNodeIds.has(nodeDbId(projectId, seed.to))
    ) {
      continue
    }
    repos.edges.upsert({
      id,
      project_id: projectId,
      from_node: nodeDbId(projectId, seed.from),
      to_node: nodeDbId(projectId, seed.to),
      weight: Number(existing?.weight ?? seed.w),
      tone: String(existing?.tone ?? seed.tone),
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

function listProjectRowsIncludingDeleted(table: 'nodes' | 'edges', projectId: string): RowData[] {
  return getMainDatabase()
    .sqlite.prepare(`select * from ${table} where project_id = ?`)
    .all(projectId) as RowData[]
}

function readGraph(projectId: string): BrainstormGraph {
  const repos = getRepositories()
  return {
    nodes: repos.nodes.list({ project_id: projectId }) as unknown as BrainstormNodeRow[],
    edges: repos.edges.list({ project_id: projectId }) as unknown as BrainstormEdgeRow[],
  }
}

function readNodeBusinessId(node: BrainstormNodeRow): string {
  const extra = parseExtra(node.extra)
  return readString(extra.businessId) ?? node.id.split('_').at(-1) ?? node.id
}

function nodeDbId(projectId: string, id: string): string {
  return `N_${projectId}_${id}`
}

function edgeDbId(projectId: string, from: string, to: string): string {
  return `E_${projectId}_${from}_${to}`
}

function readBusinessId(node: RowData, projectId: string): string {
  const extra = parseExtra(String(node.extra ?? '{}'))
  return (
    readString(extra.businessId) ??
    String(node.id ?? '').replace(new RegExp(`^N_${escapeRegExp(projectId)}_`), '')
  )
}

function sourcesForDemand(
  demandId: string,
  nodesByBusinessId: Map<string, BrainstormNodeRow>,
): string[] {
  const fallback: Record<string, string[]> = {
    R1: ['M2', 'S2', 'G1', 'O1', 'K1', 'N1'],
    R2: ['S1', 'G2', 'O2', 'K2', 'N1', 'N2'],
    R3: ['S3', 'G3', 'O2', 'K2'],
  }
  return (fallback[demandId] ?? [demandId]).filter((id) => nodesByBusinessId.has(id) || id === demandId)
}

function countObjectives(nodes: typeof OUTPUT_TREE): number {
  return nodes.reduce((sum, node) => sum + 1 + countObjectives(node.children), 0)
}

function parseExtra(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const BS_SEED_NODES: SeedNode[] = [
  {
    id: 'M0',
    col: 'material',
    y: 124,
    h: 74,
    kind: 'material',
    title: '大目标案由',
    body: '24h 内取消率持续升高，希望三周内做一版可灰度策略。',
  },
  {
    id: 'M1',
    col: 'material',
    y: 246,
    h: 70,
    kind: 'material',
    title: '用户声音样本',
    body: '真实有事、商家拒单、优惠券冲动下单被混在一起讨论。',
  },
  {
    id: 'M2',
    col: 'material',
    y: 368,
    h: 70,
    kind: 'material',
    title: '数据异常',
    body: '晚高峰取消占比高，但商家拒单也进入同一指标。',
  },
  {
    id: 'M3',
    col: 'material',
    y: 510,
    h: 70,
    kind: 'material',
    title: '履约约束',
    body: '未备餐前不得收费，VIP 取消权益不能被误伤。',
  },
  {
    id: 'S1',
    col: 'scene',
    y: 118,
    h: 72,
    kind: 'scene',
    title: '周末晚高峰冲动取消',
    body: '21:00-23:00 下单后 1h 内取消，占总取消量 63%。',
  },
  {
    id: 'S2',
    col: 'scene',
    y: 258,
    h: 72,
    kind: 'scene',
    title: '商家拒单混入口径',
    body: '履约侧拒单被看成用户取消，导致目标判断失真。',
  },
  {
    id: 'S3',
    col: 'scene',
    y: 398,
    h: 72,
    kind: 'scene',
    title: '用券 / 聚餐犹豫',
    body: '支付前决策未完成，支付后才暴露分歧并撤单。',
  },
  {
    id: 'C1',
    col: 'scene',
    y: 528,
    h: 62,
    kind: 'constraint',
    title: '硬边界',
    body: '未备餐前不得收费；VIP 保留无门槛取消。',
  },
  {
    id: 'G1',
    col: 'cluster',
    y: 142,
    h: 82,
    kind: 'cluster',
    state: 'ready',
    title: '归因口径污染',
    body: '取消来源不清，先分 actor 与 reason，再谈惩罚。',
  },
  {
    id: 'G2',
    col: 'cluster',
    y: 302,
    h: 82,
    kind: 'cluster',
    title: '取消成本不可见',
    body: '用户看不见履约损耗，确认页缺少行为后果提示。',
  },
  {
    id: 'G3',
    col: 'cluster',
    y: 480,
    h: 82,
    kind: 'cluster',
    state: 'explore',
    title: '决策前置不足',
    body: '多人决策、用券锁单、支付动作发生得太早。',
  },
  {
    id: 'O1',
    col: 'goal',
    y: 118,
    h: 86,
    kind: 'goal',
    state: 'ready',
    title: '主动取消口径可信',
    body: '先让目标本身可被复盘，不把非用户原因算进去。',
  },
  {
    id: 'O2',
    col: 'goal',
    y: 286,
    h: 86,
    kind: 'goal',
    title: '降低冲动型取消',
    body: '让用户在取消前理解成本，并减少下单后反悔。',
  },
  {
    id: 'O3',
    col: 'goal',
    y: 466,
    h: 86,
    kind: 'goal',
    state: 'explore',
    title: '灰度可控交付',
    body: '三周内只动策略与弹窗，避免扩大到订单详情重构。',
  },
  {
    id: 'K1',
    col: 'krng',
    y: 114,
    h: 60,
    kind: 'kr',
    title: 'KR · 新口径可观测',
    body: '主动取消率、商家拒单率、新旧口径差异同时可见。',
  },
  {
    id: 'N1',
    col: 'krng',
    y: 206,
    h: 60,
    kind: 'ng',
    title: 'NG · 不误罚',
    body: '商家拒单、未备餐前取消不进入用户责任。',
  },
  {
    id: 'K2',
    col: 'krng',
    y: 322,
    h: 60,
    kind: 'kr',
    title: 'KR · 确认后取消下降',
    body: '晚高峰确认后仍取消率下降，投诉率不上升。',
  },
  {
    id: 'N2',
    col: 'krng',
    y: 500,
    h: 60,
    kind: 'ng',
    title: 'NG · 不扩大工程面',
    body: '不重写订单详情页，不改退款流程。',
  },
  {
    id: 'R1',
    col: 'demand',
    y: 136,
    h: 82,
    kind: 'demand',
    state: 'ready',
    title: '取消归因细分',
    body: '新增 actor / reason / is_user_responsible 字段。',
  },
  {
    id: 'R2',
    col: 'demand',
    y: 304,
    h: 86,
    kind: 'demand',
    title: '成本提示与免责展示',
    body: '取消前展示影响、免责次数和不可收费原因。',
  },
  {
    id: 'R3',
    col: 'demand',
    y: 492,
    h: 82,
    kind: 'demand',
    state: 'explore',
    title: '下单前确认缓冲',
    body: '多人/用券场景加确认或短时缓冲，先作为候选。',
  },
]

const BS_SEED_EDGES: SeedEdge[] = [
  { from: 'M0', to: 'S1', w: 8, tone: 'material' },
  { from: 'M0', to: 'S2', w: 6, tone: 'material' },
  { from: 'M1', to: 'S2', w: 8, tone: 'material' },
  { from: 'M1', to: 'S3', w: 7, tone: 'material' },
  { from: 'M2', to: 'S1', w: 8, tone: 'material' },
  { from: 'M2', to: 'S2', w: 10, tone: 'material' },
  { from: 'M3', to: 'C1', w: 8, tone: 'constraint' },
  { from: 'S2', to: 'G1', w: 11, tone: 'cluster' },
  { from: 'C1', to: 'G1', w: 7, tone: 'constraint' },
  { from: 'S1', to: 'G2', w: 8, tone: 'cluster' },
  { from: 'S3', to: 'G2', w: 5, tone: 'cluster' },
  { from: 'S3', to: 'G3', w: 8, tone: 'cluster' },
  { from: 'C1', to: 'G3', w: 5, tone: 'constraint' },
  { from: 'G1', to: 'O1', w: 10, tone: 'goal' },
  { from: 'G2', to: 'O2', w: 9, tone: 'goal' },
  { from: 'G3', to: 'O2', w: 5, tone: 'goal' },
  { from: 'G3', to: 'O3', w: 6, tone: 'goal' },
  { from: 'O1', to: 'K1', w: 8, tone: 'kr' },
  { from: 'O1', to: 'N1', w: 8, tone: 'ng' },
  { from: 'O2', to: 'K2', w: 8, tone: 'kr' },
  { from: 'O3', to: 'N2', w: 7, tone: 'ng' },
  { from: 'K1', to: 'R1', w: 9, tone: 'demand' },
  { from: 'N1', to: 'R1', w: 7, tone: 'demand' },
  { from: 'K2', to: 'R2', w: 8, tone: 'demand' },
  { from: 'N1', to: 'R2', w: 5, tone: 'shared' },
  { from: 'N2', to: 'R2', w: 6, tone: 'shared' },
  { from: 'K2', to: 'R3', w: 5, tone: 'demand' },
]

const OUTPUT_TREE = [
  {
    idx: 'O1',
    text: '让取消率目标变得可信',
    source: 'G1',
    krs: ['主动取消率按 actor / reason 分层可观测', '新旧口径差异在看板中可对照'],
    ngs: ['商家拒单不进入用户责任', '未备餐前不得收费'],
    children: [
      {
        idx: 'O1.1',
        text: '取消归因细分',
        source: 'R1',
        krs: ['接口返回 actor / reason / is_user_responsible'],
        ngs: ['不改订单关闭时序'],
        children: [],
      },
    ],
  },
  {
    idx: 'O2',
    text: '降低冲动型取消',
    source: 'G2',
    krs: ['晚高峰确认后仍取消率下降', '投诉率不高于当前基线'],
    ngs: ['不一刀切收费', 'VIP 权益不被覆盖'],
    children: [
      {
        idx: 'O2.1',
        text: '取消成本提示与免责展示',
        source: 'R2',
        krs: ['取消确认页展示成本与免责状态'],
        ngs: ['不重写订单详情页'],
        children: [],
      },
    ],
  },
] satisfies BrainstormGenerateOutputsOutput['tree']
