import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ulid } from 'ulid'
import type {
  BrainstormEdgeRow,
  BrainstormNodeRow,
} from '../../shared/types/brainstorm'
import {
  deleteBrainstormEdge,
  deleteBrainstormNode,
  listBrainstormGraph,
  upsertBrainstormEdge,
  upsertBrainstormNode,
} from '../api/brainstorm'

export interface BrainstormColumn {
  id: string
  label: string
  add: string
  x: number
  w: number
}

export interface BrainstormNodeVm extends BrainstormNodeRow {
  bid: string
  x: number
  y: number
  w: number
  h: number
  toneClass: string
}

export interface BrainstormEdgeVm extends BrainstormEdgeRow {
  fromBid: string
  toneClass: string
  toBid: string
}

export const BS_COLUMNS: BrainstormColumn[] = [
  { id: 'material', label: '线索材料', add: '投放材料', x: 14, w: 116 },
  { id: 'scene', label: '场景 / 卡点', add: '抽场景', x: 146, w: 124 },
  { id: 'cluster', label: '模式聚类', add: '合并/拆分', x: 292, w: 126 },
  { id: 'goal', label: '目标候选', add: '命名目标', x: 440, w: 118 },
  { id: 'krng', label: 'KR / NG', add: '补信号', x: 580, w: 110 },
  { id: 'demand', label: '需求草案', add: '生成需求', x: 710, w: 98 },
]

const COLUMN_BY_ID = Object.fromEntries(BS_COLUMNS.map((column) => [column.id, column]))
const MIN_NODE_HEIGHT = 60
const MAX_NODE_HEIGHT = 520

export const useBrainstormStore = defineStore('brainstorm', () => {
  const projectId = ref<string | null>(null)
  const nodes = ref<BrainstormNodeRow[]>([])
  const edges = ref<BrainstormEdgeRow[]>([])
  const loading = ref(false)

  const nodeVms = computed(() => nodes.value.map(toNodeVm))
  const nodeById = computed(() => Object.fromEntries(nodeVms.value.map((node) => [node.id, node])))
  const nodeByBid = computed(() => Object.fromEntries(nodeVms.value.map((node) => [node.bid, node])))
  const edgeVms = computed(() =>
    edges.value
      .map((edge) => toEdgeVm(edge, nodeById.value))
      .filter((edge): edge is BrainstormEdgeVm => Boolean(edge)),
  )
  const counts = computed(() => ({
    material: nodes.value.filter((node) => node.col === 'material').length,
    scene: nodes.value.filter((node) => node.col === 'scene').length,
    cluster: nodes.value.filter((node) => node.col === 'cluster').length,
    goal: nodes.value.filter((node) => node.col === 'goal').length,
    kr: nodes.value.filter((node) => node.kind === 'kr').length,
    ng: nodes.value.filter((node) => node.kind === 'ng').length,
    demand: nodes.value.filter((node) => node.col === 'demand').length,
  }))
  const canAdvance = computed(() => counts.value.demand >= 1)

  async function load(project: string): Promise<void> {
    projectId.value = project
    loading.value = true
    try {
      const graph = await listBrainstormGraph({ projectId: project })
      nodes.value = graph.nodes
      edges.value = graph.edges
    } finally {
      loading.value = false
    }
  }

  async function moveNodeY(node: BrainstormNodeVm, y: number): Promise<void> {
    if (!projectId.value) {
      return
    }
    const graph = await upsertBrainstormNode({
      projectId: projectId.value,
      node: {
        id: node.id,
        col: node.col,
        kind: node.kind,
        state: node.state,
        title: node.title,
        body: node.body,
        pos_y: Math.max(96, Math.round(y)),
        height: node.height,
        extra: node.extra,
      },
    })
    nodes.value = graph.nodes
    edges.value = graph.edges
  }

  async function resizeNodeHeight(node: BrainstormNodeVm, height: number): Promise<void> {
    if (!projectId.value) {
      return
    }
    const graph = await upsertBrainstormNode({
      projectId: projectId.value,
      node: {
        id: node.id,
        col: node.col,
        kind: node.kind,
        state: node.state,
        title: node.title,
        body: node.body,
        pos_y: node.y,
        height: clampNodeHeight(height),
        extra: node.extra,
      },
    })
    nodes.value = graph.nodes
    edges.value = graph.edges
  }

  async function updateNodeText(
    node: BrainstormNodeVm,
    patch: { title?: string; body?: string },
  ): Promise<void> {
    if (!projectId.value) {
      return
    }
    const title = normalizeTitle(patch.title ?? node.title)
    const graph = await upsertBrainstormNode({
      projectId: projectId.value,
      node: {
        id: node.id,
        col: node.col,
        kind: node.kind,
        state: node.state,
        title,
        body: patch.body ?? node.body,
        pos_y: node.y,
        height: node.height,
        extra: node.extra,
      },
    })
    nodes.value = graph.nodes
    edges.value = graph.edges
  }

  async function createNode(column: BrainstormColumn): Promise<BrainstormNodeVm | null> {
    if (!projectId.value) {
      return null
    }
    const kind = defaultKindForColumn(column.id)
    const shortId = nextBusinessId(kind, nodes.value)
    const nowId = `N_${projectId.value}_${shortId}_${ulid()}`
    const graph = await upsertBrainstormNode({
      projectId: projectId.value,
      node: {
        id: nowId,
        col: column.id,
        kind,
        state: kind === 'demand' ? 'candidate' : null,
        title: '新模块',
        body: '在这里补充材料或结论。',
        pos_y: 112,
        height: 70,
        extra: JSON.stringify({ businessId: shortId }),
      },
    })
    nodes.value = graph.nodes
    edges.value = graph.edges
    const created = graph.nodes.find((node) => node.id === nowId)
    return created ? toNodeVm(created) : null
  }

  async function connect(from: BrainstormNodeVm, to: BrainstormNodeVm): Promise<void> {
    if (!projectId.value) {
      return
    }
    const graph = await upsertBrainstormEdge({
      projectId: projectId.value,
      edge: {
        id: `E_${projectId.value}_${from.bid}_${to.bid}`,
        from_node: from.id,
        to_node: to.id,
        weight: 5,
        tone: from.kind,
      },
    })
    nodes.value = graph.nodes
    edges.value = graph.edges
  }

  async function deleteNode(nodeId: string): Promise<void> {
    if (!projectId.value) {
      return
    }
    const graph = await deleteBrainstormNode({
      projectId: projectId.value,
      nodeId,
    })
    nodes.value = graph.nodes
    edges.value = graph.edges
  }

  async function deleteEdge(edgeId: string): Promise<void> {
    if (!projectId.value) {
      return
    }
    const graph = await deleteBrainstormEdge({
      projectId: projectId.value,
      edgeId,
    })
    nodes.value = graph.nodes
    edges.value = graph.edges
  }

  return {
    canAdvance,
    connect,
    counts,
    createNode,
    deleteEdge,
    deleteNode,
    edgeVms,
    edges,
    load,
    loading,
    moveNodeY,
    nodeByBid,
    nodeVms,
    nodes,
    projectId,
    resizeNodeHeight,
    updateNodeText,
  }
})

function toNodeVm(node: BrainstormNodeRow): BrainstormNodeVm {
  const column = COLUMN_BY_ID[node.col] ?? BS_COLUMNS[0]
  const bid = businessId(node)
  return {
    ...node,
    bid,
    x: column.x,
    y: node.pos_y,
    w: column.w,
    h: node.height,
    toneClass: [node.kind, node.state].filter(Boolean).join(' '),
  }
}

function toEdgeVm(
  edge: BrainstormEdgeRow,
  nodeById: Record<string, BrainstormNodeVm>,
): BrainstormEdgeVm | null {
  const from = nodeById[edge.from_node]
  const to = nodeById[edge.to_node]
  if (!from || !to) {
    return null
  }
  return {
    ...edge,
    fromBid: from.bid,
    toneClass: edge.tone ?? 'material',
    toBid: to.bid,
  }
}

function businessId(node: BrainstormNodeRow): string {
  const extra = parseExtra(node.extra)
  return readString(extra.businessId) ?? node.id.split('_').at(-1) ?? node.id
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

function normalizeTitle(value: string): string {
  const title = value.trim()
  return title.length > 0 ? title : '未命名模块'
}

function clampNodeHeight(value: number): number {
  return Math.min(MAX_NODE_HEIGHT, Math.max(MIN_NODE_HEIGHT, Math.round(value)))
}

function defaultKindForColumn(columnId: string): string {
  if (columnId === 'krng') {
    return 'kr'
  }
  if (columnId === 'demand') {
    return 'demand'
  }
  if (columnId === 'goal') {
    return 'goal'
  }
  if (columnId === 'cluster') {
    return 'cluster'
  }
  if (columnId === 'scene') {
    return 'scene'
  }
  return 'material'
}

function nextBusinessId(kind: string, nodes: BrainstormNodeRow[]): string {
  const prefix =
    {
      material: 'M',
      scene: 'S',
      constraint: 'C',
      cluster: 'G',
      goal: 'O',
      kr: 'K',
      ng: 'N',
      demand: 'R',
    }[kind] ?? 'M'
  const used = nodes
    .map((node) => businessId(node))
    .filter((id) => id.startsWith(prefix))
    .map((id) => Number(id.slice(prefix.length)))
    .filter(Number.isFinite)
  return `${prefix}${Math.max(0, ...used) + 1}`
}
