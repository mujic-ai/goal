import { graphlib, layout } from '@dagrejs/dagre'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ulid } from 'ulid'
import type {
  ArchitectRequirementAnchor,
  StructureEdgeRow,
  StructureKind,
  StructureNodeRow,
  StructurePortSide,
  StructureReqBindingRow,
} from '../../shared/types/architect'
import {
  autogenArchitectFromContract,
  listArchitectGraph,
  upsertArchitectNode,
} from '../api/architect'

export interface StructureFieldVm {
  name: string
  type: string
}

export interface StructureNodeVm extends StructureNodeRow {
  bid: string
  fieldRows: StructureFieldVm[]
  boundReq: string | null
  decisionIds: string[]
  idTail: string
  height: number
}

export interface StructureEdgeVm extends StructureEdgeRow {
  path: string
  labelX: number
  labelY: number
  color: string
}

interface FieldPayload {
  businessId?: string
  fields?: unknown
}

const NODE_WIDTH = 220
const KIND_ICON: Record<string, string> = {
  table: 'table',
  service: 'layers',
  api: 'api',
  event: 'bolt',
  rule: 'rule',
}

export const STRUCTURE_NODE_KINDS: { id: StructureKind; label: string; icon: string }[] = [
  { id: 'table', label: 'Table', icon: 'table' },
  { id: 'service', label: 'Service', icon: 'layers' },
  { id: 'api', label: 'API', icon: 'api' },
  { id: 'event', label: 'Event', icon: 'bolt' },
  { id: 'rule', label: 'Rule', icon: 'rule' },
]

export const useArchitectStore = defineStore('architect', () => {
  const projectId = ref<string | null>(null)
  const nodes = ref<StructureNodeRow[]>([])
  const edges = ref<StructureEdgeRow[]>([])
  const bindings = ref<StructureReqBindingRow[]>([])
  const requirements = ref<ArchitectRequirementAnchor[]>([])
  const selectedNodeId = ref<string | null>(null)
  const loading = ref(false)
  const blocker = ref('')

  const bindingByNode = computed(() => {
    const output: Record<string, StructureReqBindingRow[]> = {}
    for (const binding of bindings.value) {
      output[binding.structure_node_id] ??= []
      output[binding.structure_node_id].push(binding)
    }
    return output
  })
  const nodeVms = computed(() =>
    nodes.value
      .map((node) => toNodeVm(node, bindingByNode.value[node.id] ?? []))
      .sort((left, right) => left.pos_x - right.pos_x || left.pos_y - right.pos_y),
  )
  const nodeById = computed(() => Object.fromEntries(nodeVms.value.map((node) => [node.id, node])))
  const edgeVms = computed(() =>
    edges.value
      .map((edge) => toEdgeVm(edge, nodeById.value))
      .filter((edge): edge is StructureEdgeVm => Boolean(edge)),
  )
  const boundNodeCount = computed(() => new Set(bindings.value.map((binding) => binding.structure_node_id)).size)
  const canAdvance = computed(() => validationError.value.length === 0)
  const validationError = computed(() => {
    if (nodes.value.length === 0) {
      return '结构对象尚未生成。'
    }
    if (requirements.value.length === 0) {
      return '尚未锁定需求合同。'
    }
    const missingReq = requirements.value.filter(
      (req) => !bindings.value.some((binding) => binding.req_id === req.id),
    )
    if (missingReq.length > 0) {
      return `${missingReq.map((req) => req.id).join(' / ')} 尚未绑定结构对象。`
    }
    const incompleteApi = nodeVms.value.find(
      (node) =>
        node.kind === 'api' &&
        (!node.fieldRows.some((field) => field.name.startsWith('body:')) ||
          !node.fieldRows.some((field) => field.name.startsWith('returns:'))),
    )
    if (incompleteApi) {
      return `${incompleteApi.title} 缺少 body / returns 字段。`
    }
    return ''
  })

  async function load(project: string): Promise<void> {
    projectId.value = project
    loading.value = true
    try {
      const graph = await listArchitectGraph({ projectId: project })
      applyGraph(graph)
      selectedNodeId.value ??= nodeVms.value.find((node) => node.bid === 'svc-cancel')?.id ?? null
    } finally {
      loading.value = false
    }
  }

  async function regenerateFromContract(): Promise<void> {
    if (!projectId.value) {
      return
    }
    const graph = await autogenArchitectFromContract({ projectId: projectId.value })
    applyGraph(graph)
  }

  async function moveNode(node: StructureNodeVm, x: number, y: number): Promise<void> {
    if (!projectId.value) {
      return
    }
    const graph = await upsertArchitectNode({
      projectId: projectId.value,
      node: {
        ...node,
        pos_x: Math.round(Math.max(10, x)),
        pos_y: Math.round(Math.max(76, y)),
      },
      bindings: bindingByNode.value[node.id] ?? [],
    })
    applyGraph(graph)
  }

  async function createNode(kind: StructureKind, x = 300, y = 120): Promise<void> {
    if (!projectId.value) {
      return
    }
    const businessId = `${kind}-${ulid().slice(-4).toLowerCase()}`
    const id = `AR_${projectId.value}_${businessId}`
    const firstReq = requirements.value[0]
    const graph = await upsertArchitectNode({
      projectId: projectId.value,
      node: {
        id,
        project_id: projectId.value,
        kind,
        title: `New ${kind}`,
        description: '补充结构职责。',
        fields: JSON.stringify({ businessId, fields: [] }),
        pos_x: Math.round(x),
        pos_y: Math.round(y),
      },
      bindings: firstReq
        ? [
            {
              structure_node_id: id,
              req_id: firstReq.id,
              decision_ids: JSON.stringify(firstReq.output ? firstReq.output.split('+') : []),
            },
          ]
        : [],
    })
    applyGraph(graph)
    selectedNodeId.value = id
  }

  async function autoLayout(): Promise<void> {
    if (!projectId.value) {
      return
    }
    const graph = new graphlib.Graph()
    graph.setGraph({ rankdir: 'LR', nodesep: 56, ranksep: 78, marginx: 20, marginy: 86 })
    graph.setDefaultEdgeLabel(() => ({}))
    for (const node of nodeVms.value) {
      graph.setNode(node.id, { width: NODE_WIDTH, height: node.height })
    }
    for (const edge of edges.value) {
      graph.setEdge(edge.from_node, edge.to_node)
    }
    layout(graph)
    const patches = nodeVms.value.map((node) => {
      const positioned = graph.node(node.id) as { x: number; y: number } | undefined
      return {
        node,
        x: Math.round((positioned?.x ?? node.pos_x + NODE_WIDTH / 2) - NODE_WIDTH / 2),
        y: Math.round((positioned?.y ?? node.pos_y + node.height / 2) - node.height / 2),
      }
    })
    const minX = Math.min(...patches.map((patch) => patch.x))
    const minY = Math.min(...patches.map((patch) => patch.y))
    for (const patch of patches) {
      const graphOutput = await upsertArchitectNode({
        projectId: projectId.value,
        node: {
          ...patch.node,
          pos_x: patch.x - minX + 20,
          pos_y: patch.y - minY + 96,
        },
        bindings: bindingByNode.value[patch.node.id] ?? [],
      })
      applyGraph(graphOutput)
    }
  }

  function selectNode(id: string): void {
    selectedNodeId.value = id
  }

  function setBlocker(nextBlocker: string): void {
    blocker.value = nextBlocker
  }

  function iconForKind(kind: string): string {
    return KIND_ICON[kind] ?? 'rule'
  }

  function applyGraph(graph: {
    nodes: StructureNodeRow[]
    edges: StructureEdgeRow[]
    bindings: StructureReqBindingRow[]
    requirements: ArchitectRequirementAnchor[]
  }): void {
    nodes.value = graph.nodes
    edges.value = graph.edges
    bindings.value = graph.bindings
    requirements.value = graph.requirements
  }

  return {
    autoLayout,
    blocker,
    boundNodeCount,
    canAdvance,
    createNode,
    edgeVms,
    edges,
    iconForKind,
    load,
    loading,
    moveNode,
    nodeVms,
    nodes,
    projectId,
    regenerateFromContract,
    requirements,
    selectNode,
    selectedNodeId,
    setBlocker,
    validationError,
  }
})

function toNodeVm(node: StructureNodeRow, bindings: StructureReqBindingRow[]): StructureNodeVm {
  const payload = parseFieldPayload(node.fields)
  const bid = readString(payload.businessId) ?? node.id.split('_').at(-1) ?? node.id
  const fieldRows = normalizeFields(payload.fields)
  const firstBinding = bindings[0]
  return {
    ...node,
    bid,
    boundReq: firstBinding?.req_id ?? null,
    decisionIds: firstBinding ? parseDecisionIds(firstBinding.decision_ids) : [],
    fieldRows,
    height: 84 + Math.min(fieldRows.length, 4) * 17 + 26,
    idTail: bid.slice(-4),
  }
}

function toEdgeVm(
  edge: StructureEdgeRow,
  nodeById: Record<string, StructureNodeVm>,
): StructureEdgeVm | null {
  const from = nodeById[edge.from_node]
  const to = nodeById[edge.to_node]
  if (!from || !to) {
    return null
  }
  const p1 = port(rectForNode(from), normalizeSide(edge.side_from, 'r'))
  const p2 = port(rectForNode(to), normalizeSide(edge.side_to, 'l'))
  const c1 =
    normalizeSide(edge.side_from, 'r') === 'r'
      ? { x: p1.x + 50, y: p1.y }
      : { x: p1.x, y: p1.y + 50 }
  const c2 =
    normalizeSide(edge.side_to, 'l') === 'l'
      ? { x: p2.x - 50, y: p2.y }
      : { x: p2.x, y: p2.y - 50 }
  return {
    ...edge,
    color: edgeColor(from.kind),
    labelX: (p1.x + p2.x) / 2,
    labelY: (p1.y + p2.y) / 2,
    path: `M ${p1.x} ${p1.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p2.x} ${p2.y}`,
  }
}

function rectForNode(node: StructureNodeVm) {
  return { x: node.pos_x, y: node.pos_y, w: NODE_WIDTH, h: node.height }
}

function port(rect: { x: number; y: number; w: number; h: number }, side: StructurePortSide) {
  if (side === 'l') {
    return { x: rect.x, y: rect.y + rect.h / 2 }
  }
  if (side === 'r') {
    return { x: rect.x + rect.w, y: rect.y + rect.h / 2 }
  }
  if (side === 't') {
    return { x: rect.x + rect.w / 2, y: rect.y }
  }
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h }
}

function normalizeSide(value: unknown, fallback: StructurePortSide): StructurePortSide {
  return value === 'l' || value === 'r' || value === 't' || value === 'b' ? value : fallback
}

function edgeColor(kind: string): string {
  if (kind === 'rule') {
    return 'oklch(0.78 0.13 145)'
  }
  if (kind === 'table') {
    return 'oklch(0.74 0.13 220)'
  }
  return 'oklch(0.62 0.05 264)'
}

function parseFieldPayload(raw: string): FieldPayload {
  try {
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as FieldPayload
    }
    return { fields: parsed }
  } catch {
    return { fields: [] }
  }
}

function normalizeFields(value: unknown): StructureFieldVm[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value.map((field) => {
    if (Array.isArray(field)) {
      return { name: String(field[0] ?? ''), type: String(field[1] ?? '') }
    }
    return { name: String(field), type: '' }
  })
}

function parseDecisionIds(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}
