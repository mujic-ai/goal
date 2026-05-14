import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ulid } from 'ulid'
import type {
  FlowEdgeRow,
  PageNodeKind,
  PageNodeRow,
  PageReqBindingRow,
  StoryboardRequirementAnchor,
} from '../../shared/types/storyboard'
import {
  listStoryboardGraph,
  selectStoryboardPage,
  upsertStoryboardNode,
} from '../api/storyboard'

export interface PageNodeVm extends PageNodeRow {
  bid: string
  displayMeta: string
  contract: string
  miniKind: string
  req: string | null
  type: string
}

export interface FlowEdgeVm extends FlowEdgeRow {
  bid: string
}

export interface StateLogRow {
  id: string
  title: string
  trail: string
}

interface MetaPayload {
  businessId?: string
  contract?: string
  displayMeta?: string
  miniKind?: string
  type?: string
}

const KIND_ICON: Record<string, string> = {
  action: 'bolt',
  branch: 'page',
  condition: 'diamond',
  page: 'page',
  request: 'api',
  state: 'history',
}

const STATE_LOG: Record<string, [string, string]> = {
  A1: ['点击取消订单', 'P1 → R1'],
  R1: ['预览罚金', 'loading'],
  C1: ['锁单判断', 'P2 / P2B'],
  R2: ['提交取消', 'pending'],
  C2: ['响应结果', 'P3 / E1'],
}

export const useStoryboardStore = defineStore('storyboard', () => {
  const projectId = ref<string | null>(null)
  const nodes = ref<PageNodeRow[]>([])
  const edges = ref<FlowEdgeRow[]>([])
  const bindings = ref<PageReqBindingRow[]>([])
  const requirements = ref<StoryboardRequirementAnchor[]>([])
  const structureApis = ref<string[]>([])
  const loading = ref(false)
  const blocker = ref('')

  const bindingByNode = computed(() => {
    const output: Record<string, PageReqBindingRow[]> = {}
    for (const binding of bindings.value) {
      output[binding.page_node_id] ??= []
      output[binding.page_node_id].push(binding)
    }
    return output
  })
  const nodeVms = computed(() =>
    nodes.value
      .map((node) => toNodeVm(node, bindingByNode.value[node.id] ?? []))
      .sort((left, right) => left.pos_x - right.pos_x || left.pos_y - right.pos_y),
  )
  const edgeVms = computed(() => edges.value.map(toEdgeVm))
  const selectedPage = computed(
    () => nodeVms.value.find((node) => node.selected === 1) ?? nodeVms.value[0] ?? null,
  )
  const builderPages = computed(() =>
    nodeVms.value.filter((node) => node.kind === 'page' || node.kind === 'branch'),
  )
  const pageNodeCount = computed(() => builderPages.value.length)
  const requestNodes = computed(() => nodeVms.value.filter((node) => node.kind === 'request'))
  const conditionNodes = computed(() => nodeVms.value.filter((node) => node.kind === 'condition'))
  const boundCardCount = computed(() => new Set(bindings.value.map((binding) => binding.page_node_id)).size)
  const stateLog = computed<StateLogRow[]>(() =>
    Object.entries(STATE_LOG).map(([id, [title, trail]]) => ({ id, title, trail })),
  )
  const metrics = computed(() => [
    `${nodes.value.length} cards`,
    `${pageNodeCount.value} pages`,
    `${edges.value.length} transitions`,
    `${requestNodes.value.length} requests`,
    `${requirements.value.length} req anchors`,
  ])
  const checks = computed(() => [
    {
      id: 'coverage',
      state: missingReqIds.value.length === 0 ? 'ok' : 'warn',
      text:
        missingReqIds.value.length === 0
          ? '页面节点已覆盖主线'
          : `${missingReqIds.value.join(' / ')} 未绑定页面`,
    },
    {
      id: 'split',
      state: requestNodes.value.length >= structureApis.value.length ? 'ok' : 'warn',
      text: '动作/请求已拆成独立卡片',
    },
    {
      id: 'bound',
      state: boundCardCount.value === nodes.value.length ? 'ok' : 'warn',
      text: `${boundCardCount.value} 张动线卡已绑定需求合同`,
    },
    {
      id: 'branch',
      state: conditionNodes.value.length >= 2 ? 'ok' : 'warn',
      text: `${conditionNodes.value.length} 个条件分支已显式标注`,
    },
    {
      id: 'copy',
      state: selectedPage.value?.miniKind === 'blocked' ? 'ok' : 'warn',
      text: 'P2 仍需确认禁用态文案',
    },
  ])
  const missingReqIds = computed(() =>
    requirements.value
      .filter((req) => !bindings.value.some((binding) => binding.req_id === req.id))
      .map((req) => req.id),
  )
  const validationError = computed(() => {
    if (requirements.value.length === 0) {
      return '尚未锁定需求合同。'
    }
    if (structureApis.value.length === 0) {
      return '04 尚未产生 API 结构对象。'
    }
    if (missingReqIds.value.length > 0) {
      return `${missingReqIds.value.join(' / ')} 尚未绑定页面节点。`
    }
    const captions = requestNodes.value.map((node) => node.caption ?? '')
    const missingApi = structureApis.value.filter(
      (api) => !captions.some((caption) => caption.includes(api)),
    )
    if (missingApi.length > 0) {
      return `${missingApi.join(' / ')} 尚未出现在请求卡片中。`
    }
    return ''
  })
  const canAdvance = computed(() => validationError.value.length === 0)

  async function load(project: string): Promise<void> {
    projectId.value = project
    loading.value = true
    try {
      const graph = await listStoryboardGraph({ projectId: project })
      applyGraph(graph)
    } finally {
      loading.value = false
    }
  }

  async function selectPage(pageNodeId: string | null): Promise<void> {
    if (!projectId.value) {
      return
    }
    const graph = await selectStoryboardPage({ projectId: projectId.value, pageNodeId })
    applyGraph(graph)
  }

  async function createNode(kind: PageNodeKind, x = 520, y = 180): Promise<void> {
    if (!projectId.value) {
      return
    }
    const businessId = `${kind[0].toUpperCase()}${nodes.value.length + 1}_${ulid().slice(-3)}`
    const firstReq = requirements.value[0]
    const id = `SB_${projectId.value}_${businessId}`
    const graph = await upsertStoryboardNode({
      projectId: projectId.value,
      node: {
        id,
        project_id: projectId.value,
        kind,
        title: '新增动线卡',
        caption: '补充页面或状态说明',
        meta: JSON.stringify({
          businessId,
          contract: firstReq?.from.replace('03 · ', '') ?? '',
          displayMeta: 'user edit',
          miniKind: kind === 'page' ? 'order-detail' : '',
          type: typeForKind(kind),
        }),
        pos_x: Math.round(x),
        pos_y: Math.round(y),
        mini_ui: kind === 'page' ? 'order-detail' : '',
        selected: 0,
      },
      bindings: firstReq
        ? [
            {
              page_node_id: id,
              req_id: firstReq.id,
              contract: firstReq.from.replace('03 · ', ''),
            },
          ]
        : [],
    })
    applyGraph(graph)
  }

  function setBlocker(nextBlocker: string): void {
    blocker.value = nextBlocker
  }

  function iconForKind(kind: string): string {
    return KIND_ICON[kind] ?? 'history'
  }

  function applyGraph(graph: {
    nodes: PageNodeRow[]
    edges: FlowEdgeRow[]
    bindings: PageReqBindingRow[]
    requirements: StoryboardRequirementAnchor[]
    structureApis: string[]
  }): void {
    nodes.value = graph.nodes
    edges.value = graph.edges
    bindings.value = graph.bindings
    requirements.value = graph.requirements
    structureApis.value = graph.structureApis
  }

  return {
    blocker,
    boundCardCount,
    builderPages,
    canAdvance,
    checks,
    conditionNodes,
    createNode,
    edgeVms,
    edges,
    iconForKind,
    load,
    loading,
    metrics,
    nodeVms,
    nodes,
    pageNodeCount,
    projectId,
    requestNodes,
    requirements,
    selectPage,
    selectedPage,
    setBlocker,
    stateLog,
    structureApis,
    validationError,
  }
})

function toNodeVm(node: PageNodeRow, bindings: PageReqBindingRow[]): PageNodeVm {
  const meta = parseMeta(node.meta)
  const binding = bindings[0]
  return {
    ...node,
    bid: readString(meta.businessId) ?? node.id.split('_').at(-1) ?? node.id,
    contract: readString(meta.contract) ?? binding?.contract ?? '',
    displayMeta: readString(meta.displayMeta) ?? '',
    miniKind: node.mini_ui || readString(meta.miniKind) || '',
    req: binding?.req_id ?? null,
    type: readString(meta.type) ?? typeForKind(node.kind),
  }
}

function toEdgeVm(edge: FlowEdgeRow): FlowEdgeVm {
  return {
    ...edge,
    bid: edge.id.split('_').at(-1) ?? edge.id,
  }
}

function parseMeta(raw: string | null): MetaPayload {
  try {
    const parsed = JSON.parse(raw ?? '{}') as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as MetaPayload)
      : {}
  } catch {
    return {}
  }
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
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
