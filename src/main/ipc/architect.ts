import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type {
  ArchitectGraph,
  ArchitectUpsertEdgeInput,
  ArchitectUpsertNodeInput,
  StructureEdgeRow,
  StructureNodeRow,
  StructureReqBindingRow,
} from '../../shared/types/architect'
import { getRepositories } from '../db/bootstrap'
import type { RowData } from '../db/repos/base'
import { registerIpcHandler } from './register'

interface SeedStructureNode {
  id: string
  kind: string
  x: number
  y: number
  title: string
  desc: string
  req: string
  from: string
  fields: string[][]
}

interface SeedStructureEdge {
  from: string
  to: string
  label: string
  side: [string, string]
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
      description: z.string().nullable().optional(),
      fields: z.string().optional(),
      pos_x: z.number().int().optional(),
      pos_y: z.number().int().optional(),
    })
    .passthrough(),
  bindings: z
    .array(
      z.object({
        structure_node_id: z.string().min(1),
        req_id: z.string().min(1),
        decision_ids: z.string().default('[]'),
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
      side_from: z.string().nullable().optional(),
      side_to: z.string().nullable().optional(),
    })
    .passthrough(),
})

export function registerArchitectHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.architect.listGraph, graphInputSchema, ({ projectId }) =>
    listArchitectGraph(projectId),
  )
  registerIpcHandler(IPC_CHANNELS.architect.upsertNode, nodeSchema, (input) => upsertNode(input))
  registerIpcHandler(IPC_CHANNELS.architect.upsertEdge, edgeSchema, (input) => upsertEdge(input))
  registerIpcHandler(IPC_CHANNELS.architect.autogenFromContract, graphInputSchema, ({ projectId }) =>
    autogenFromContract(projectId),
  )
}

export function listArchitectGraph(projectId: string): ArchitectGraph {
  ensureArchitectSeed(projectId)
  return readGraph(projectId)
}

export function autogenFromContract(projectId: string): ArchitectGraph {
  ensureArchitectSeed(projectId)
  return readGraph(projectId)
}

export function upsertNode(input: ArchitectUpsertNodeInput): ArchitectGraph {
  const repos = getRepositories()
  const now = new Date().toISOString()
  const existing = repos.structure_nodes.get(input.node.id) as RowData | null
  repos.structure_nodes.upsert({
    id: input.node.id,
    project_id: input.projectId,
    kind: input.node.kind,
    title: input.node.title,
    description: input.node.description ?? existing?.description ?? null,
    fields: input.node.fields ?? String(existing?.fields ?? '[]'),
    pos_x: input.node.pos_x ?? Number(existing?.pos_x ?? 20),
    pos_y: input.node.pos_y ?? Number(existing?.pos_y ?? 120),
    created_at: String(existing?.created_at ?? now),
    updated_at: now,
    version: Number(existing?.version ?? 1),
    deleted_at: null,
  })

  for (const binding of input.bindings ?? []) {
    repos.structure_req_bindings.upsert({
      structure_node_id: binding.structure_node_id,
      req_id: binding.req_id,
      decision_ids: binding.decision_ids ?? '[]',
    })
  }

  return readGraph(input.projectId)
}

export function upsertEdge(input: ArchitectUpsertEdgeInput): ArchitectGraph {
  const repos = getRepositories()
  const now = new Date().toISOString()
  const existing = repos.structure_edges.get(input.edge.id) as RowData | null
  repos.structure_edges.upsert({
    id: input.edge.id,
    project_id: input.projectId,
    from_node: input.edge.from_node,
    to_node: input.edge.to_node,
    label: input.edge.label ?? existing?.label ?? null,
    side_from: input.edge.side_from ?? existing?.side_from ?? 'r',
    side_to: input.edge.side_to ?? existing?.side_to ?? 'l',
    created_at: String(existing?.created_at ?? now),
    updated_at: now,
    deleted_at: null,
  })
  return readGraph(input.projectId)
}

export function ensureArchitectSeed(projectId: string): void {
  if (!shouldUsePrototypeSeed(projectId)) {
    return
  }
  const repos = getRepositories()
  const now = new Date().toISOString()
  const current = repos.structure_nodes.list({ project_id: projectId }) as RowData[]
  const byBusinessId = new Map(
    current.map((node) => [readBusinessId(node, projectId), node] as const),
  )
  const requirementIds = new Set(
    (repos.requirements.list({ project_id: projectId }) as RowData[]).map((req) =>
      String(req.id),
    ),
  )

  for (const seed of STRUCTURE_NODES) {
    const dbId = nodeDbId(projectId, seed.id)
    const existing = (repos.structure_nodes.get(dbId) as RowData | null) ?? byBusinessId.get(seed.id)
    const fields = mergeFieldPayload(String(existing?.fields ?? ''), seed.id, seed.fields)
    repos.structure_nodes.upsert({
      id: dbId,
      project_id: projectId,
      kind: String(existing?.kind ?? seed.kind),
      title: String(existing?.title ?? seed.title),
      description: String(existing?.description ?? seed.desc),
      fields,
      pos_x: Number(existing?.pos_x ?? seed.x),
      pos_y: Number(existing?.pos_y ?? seed.y),
      created_at: String(existing?.created_at ?? now),
      updated_at: now,
      version: Number(existing?.version ?? 1),
      deleted_at: null,
    })

    if (requirementIds.has(seed.req)) {
      repos.structure_req_bindings.upsert({
        structure_node_id: dbId,
        req_id: seed.req,
        decision_ids: JSON.stringify(seed.from.split('+')),
      })
    }
  }

  for (const edge of STRUCTURE_EDGES) {
    const id = edgeDbId(projectId, edge.from, edge.to)
    const existing = repos.structure_edges.get(id) as RowData | null
    repos.structure_edges.upsert({
      id,
      project_id: projectId,
      from_node: nodeDbId(projectId, edge.from),
      to_node: nodeDbId(projectId, edge.to),
      label: String(existing?.label ?? edge.label),
      side_from: String(existing?.side_from ?? edge.side[0]),
      side_to: String(existing?.side_to ?? edge.side[1]),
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

function readGraph(projectId: string): ArchitectGraph {
  const repos = getRepositories()
  const nodes = repos.structure_nodes.list({ project_id: projectId }) as unknown as StructureNodeRow[]
  const edges = repos.structure_edges.list({ project_id: projectId }) as unknown as StructureEdgeRow[]
  const nodeIds = new Set(nodes.map((node) => node.id))
  const bindings = (repos.structure_req_bindings.list() as unknown as StructureReqBindingRow[]).filter(
    (binding) => nodeIds.has(binding.structure_node_id),
  )
  const requirementRows = repos.requirements.list({ project_id: projectId }) as RowData[]
  const sourcesByReq = sourceMapForRequirements(requirementRows.map((req) => String(req.id)))
  const outputByReq = outputMapForBindings(bindings)

  return {
    nodes,
    edges,
    bindings,
    requirements: requirementRows.map((req) => ({
      id: String(req.id),
      title: String(req.title),
      source: sourcesByReq.get(String(req.id))?.join(' / ') ?? '',
      output: outputByReq.get(String(req.id))?.join('+') ?? '',
    })),
  }
}

function sourceMapForRequirements(reqIds: string[]): Map<string, string[]> {
  const reqIdSet = new Set(reqIds)
  const output = new Map(reqIds.map((id) => [id, [] as string[]]))
  for (const source of getRepositories().req_sources.list() as RowData[]) {
    const reqId = String(source.req_id)
    if (!reqIdSet.has(reqId)) {
      continue
    }
    output.get(reqId)?.push(String(source.source_id))
  }
  return output
}

function outputMapForBindings(bindings: StructureReqBindingRow[]): Map<string, string[]> {
  const output = new Map<string, string[]>()
  for (const binding of bindings) {
    const decisions = parseDecisionIds(binding.decision_ids)
    const list = output.get(binding.req_id) ?? []
    for (const decision of decisions) {
      if (!list.includes(decision)) {
        list.push(decision)
      }
    }
    output.set(binding.req_id, list)
  }
  return output
}

function parseDecisionIds(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function mergeFieldPayload(raw: string, businessId: string, fields: string[][]): string {
  const parsed = parseFieldsPayload(raw)
  return JSON.stringify({
    ...parsed,
    businessId,
    fields: Array.isArray(parsed.fields) && parsed.fields.length > 0 ? parsed.fields : fields,
  })
}

function parseFieldsPayload(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : { fields: parsed }
  } catch {
    return {}
  }
}

function readBusinessId(node: RowData, projectId: string): string {
  const parsed = parseFieldsPayload(String(node.fields ?? ''))
  const businessId = parsed.businessId
  if (typeof businessId === 'string') {
    return businessId
  }
  return String(node.id).replace(`AR_${projectId}_`, '')
}

function nodeDbId(projectId: string, id: string): string {
  return `AR_${projectId}_${id}`
}

function edgeDbId(projectId: string, from: string, to: string): string {
  return `AR_E_${projectId}_${from}_${to}`
}

const STRUCTURE_NODES: SeedStructureNode[] = [
  {
    id: 'tbl-orders',
    kind: 'table',
    x: 20,
    y: 120,
    title: 'orders',
    desc: '存订单和取消状态。',
    req: 'REQ-1',
    from: 'C1',
    fields: [
      ['id', 'bigint'],
      ['status', 'enum'],
      ['cancel_at', 'datetime'],
      ['cancel_fee', 'decimal'],
    ],
  },
  {
    id: 'tbl-events',
    kind: 'table',
    x: 20,
    y: 410,
    title: 'cancellation_events',
    desc: '记录每次取消的快照，用于审计。',
    req: 'REQ-3',
    from: 'D4',
    fields: [
      ['order_id', 'fk'],
      ['reason', 'varchar'],
      ['fee_charged', 'decimal'],
      ['actor', 'enum'],
    ],
  },
  {
    id: 'svc-cancel',
    kind: 'service',
    x: 290,
    y: 100,
    title: 'CancellationService',
    desc: '编排取消流程：校验 → 计费 → 落库 → 发事件。',
    req: 'REQ-1',
    from: 'D1',
    fields: [['validate()'], ['execute()'], ['preview()']],
  },
  {
    id: 'svc-fee',
    kind: 'service',
    x: 290,
    y: 290,
    title: 'FeeCalculator',
    desc: '按规则算出本次取消应收。',
    req: 'REQ-1',
    from: 'D1',
    fields: [['estimate(order, now)'], ['graduated[]']],
  },
  {
    id: 'rule-fee',
    kind: 'rule',
    x: 290,
    y: 470,
    title: 'FeeRule',
    desc: '分级惩罚规则、VIP 豁免、首次免罚。',
    req: 'REQ-2',
    from: 'D1+D2+C2',
    fields: [['when within 1h'], ['then graduated'], ['except VIP']],
  },
  {
    id: 'api-cancel',
    kind: 'api',
    x: 580,
    y: 100,
    title: 'POST /orders/:id/cancel',
    desc: '对客户端公开的取消接口。',
    req: 'REQ-1',
    from: 'D1',
    fields: [['body: reason?'], ['returns: {fee, summary}']],
  },
  {
    id: 'api-preview',
    kind: 'api',
    x: 580,
    y: 270,
    title: 'POST /orders/:id/cancel-preview',
    desc: '弹窗预算费用调用。',
    req: 'REQ-1',
    from: 'D3',
    fields: [['body: nothing'], ['returns: {fee_cents, remain_free}']],
  },
  {
    id: 'evt-cancel',
    kind: 'event',
    x: 580,
    y: 460,
    title: 'OrderCancelled',
    desc: '对数仓/风控/客服广播。',
    req: 'REQ-3',
    from: 'D4',
    fields: [['actor'], ['fee_charged'], ['at']],
  },
]

const STRUCTURE_EDGES: SeedStructureEdge[] = [
  { from: 'tbl-orders', to: 'svc-cancel', label: 'reads/writes', side: ['r', 'l'] },
  { from: 'svc-cancel', to: 'svc-fee', label: 'calls', side: ['b', 't'] },
  { from: 'svc-cancel', to: 'api-cancel', label: 'exposes', side: ['r', 'l'] },
  { from: 'svc-fee', to: 'api-preview', label: 'exposes', side: ['r', 'l'] },
  { from: 'rule-fee', to: 'svc-fee', label: 'validates', side: ['t', 'b'] },
  { from: 'svc-cancel', to: 'evt-cancel', label: 'emits', side: ['b', 'l'] },
  { from: 'tbl-events', to: 'svc-cancel', label: 'appends', side: ['r', 'l'] },
]
