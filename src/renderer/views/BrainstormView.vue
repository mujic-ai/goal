<script setup lang="ts">
import '@vue-flow/core/dist/style.css'
import { ConnectionMode, Position, VueFlow } from '@vue-flow/core'
import type { Connection, Edge as VueFlowEdge, Node as VueFlowNode, NodeDragEvent } from '@vue-flow/core'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BrainstormFlowNode, BrainstormSankeyEdge } from '../components/brainstorm'
import Icon from '../components/icons/Icon.vue'
import { BS_COLUMNS, type BrainstormNodeVm, useBrainstormStore } from '../stores/brainstorm'
import { useCopilotStore } from '../stores/copilot'
import { useProjectStore } from '../stores/project'

interface BrainstormFlowNodeData {
  node: BrainstormNodeVm
}

interface BrainstormSankeyEdgeData {
  toneClass: string
  weight: number
}

const graph = useBrainstormStore()
const projects = useProjectStore()
const copilot = useCopilotStore()
const router = useRouter()
const columnRank = Object.fromEntries(BS_COLUMNS.map((column, index) => [column.id, index]))
const defaultViewport = { x: 0, y: 0, zoom: 1 }
const showGoalPin = ref(true)
const selectedNodeId = ref<string | null>(null)
const inspectorTitle = ref('')
const inspectorBody = ref('')

const laneChips = computed(() => [
  { id: 'material', className: 'material', label: '材料', count: graph.counts.material },
  { id: 'scene', className: 'scene', label: '场景/卡点', count: graph.counts.scene },
  { id: 'cluster', className: 'cluster', label: '聚类', count: graph.counts.cluster },
  { id: 'goal', className: 'goal', label: '目标', count: graph.counts.goal },
  { id: 'kr', className: 'kr', label: 'KR', count: graph.counts.kr },
  { id: 'ng', className: 'ng', label: 'NG', count: graph.counts.ng },
  { id: 'demand', className: 'demand', label: '需求', count: graph.counts.demand },
])
const materials = computed(() =>
  graph.nodes
    .filter((node) => node.col === 'material')
    .map((node) => ({ id: businessId(node.id), title: node.title, body: node.body ?? '' })),
)
const clusters = computed(() =>
  graph.nodes
    .filter((node) => node.col === 'cluster')
    .map((node) => ({ id: businessId(node.id), title: node.title })),
)
const flowNodes = computed<VueFlowNode<BrainstormFlowNodeData>[]>(() =>
  graph.nodeVms.map((node) => ({
    id: node.id,
    type: 'bs-module',
    position: { x: node.x, y: node.y },
    width: node.w,
    height: node.h,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    draggable: true,
    connectable: true,
    selectable: true,
    extent: [
      [node.x, 96],
      [node.x + node.w, 640 + node.h],
    ],
    data: { node },
  })),
)
const flowEdges = computed<VueFlowEdge<BrainstormSankeyEdgeData>[]>(() =>
  graph.edgeVms.map((edge) => ({
    id: edge.id,
    type: 'bs-sankey',
    source: edge.from_node,
    target: edge.to_node,
    sourceHandle: 'out',
    targetHandle: 'in',
    selectable: true,
    interactionWidth: Math.max(14, edge.weight + 8),
    data: {
      toneClass: edge.toneClass,
      weight: edge.weight,
    },
  })),
)
const selectedNode = computed(
  () => graph.nodeVms.find((node) => node.id === selectedNodeId.value) ?? null,
)
const selectedLinks = computed(() => {
  const nodeId = selectedNodeId.value
  if (!nodeId) {
    return []
  }
  return graph.edgeVms.filter((edge) => edge.from_node === nodeId || edge.to_node === nodeId)
})

watch(
  selectedNode,
  (node) => {
    inspectorTitle.value = node?.title ?? ''
    inspectorBody.value = node?.body ?? ''
  },
  { immediate: true },
)

onMounted(async () => {
  await projects.refresh()
  let project = projects.currentProject
  if (!project) {
    project = await projects.create({
      name: 'Reservation v2 — late-cancel policy',
      goal: '降低 24h 内取消订单占比',
    })
  }
  await graph.load(project.id)
  seedCopilot()
})

function seedCopilot(): void {
  copilot.addAiMessage({
    id: 'brainstorm-strong-seed',
    stage: 'brainstorm',
    body: '我先标出强结论和弱结论。强结论会写进右侧结构，弱结论只保留为候选。',
    suggestions: [
      {
        id: 'bs-confident-r1',
        title: '取消归因细分证据充足',
        tag: 'CONFIDENT',
        body: 'M2、S2、G1、O1、K1、N1 已形成完整来源链，可以进入 R1 需求草案。',
        acceptLabel: '确认链路',
        ignoreLabel: '先放着',
      },
      {
        id: 'bs-weak-r3',
        title: '下单前确认缓冲仍是弱结论',
        tag: 'WEAK',
        body: 'R3 目前只有 S3/G3 支撑，缺少可量化 KR，先保留 explore 状态。',
        acceptLabel: '保留候选',
        ignoreLabel: '忽略',
      },
    ],
  })
}

async function suggestCluster(): Promise<void> {
  await copilot.ask({
    body: '请基于当前材料给出聚类建议。',
    template: 'brainstorm/cluster-suggest',
    vars: {
      materials: materials.value,
      existingClusters: clusters.value,
      userQuery: '建议聚类',
    },
    stage: 'brainstorm',
  })
}

function isValidConnection(connection: Connection): boolean {
  if (connection.source === connection.target) {
    return false
  }
  const from = graph.nodeVms.find((node) => node.id === connection.source)
  const to = graph.nodeVms.find((node) => node.id === connection.target)
  if (!from || !to) {
    return false
  }
  return (columnRank[from.col] ?? -1) < (columnRank[to.col] ?? -1)
}

async function onConnect(connection: Connection): Promise<void> {
  if (!isValidConnection(connection)) {
    return
  }
  const from = graph.nodeVms.find((node) => node.id === connection.source)
  const to = graph.nodeVms.find((node) => node.id === connection.target)
  if (from && to) {
    await graph.connect(from, to)
  }
}

async function onNodeDragStop({ node }: NodeDragEvent): Promise<void> {
  const source = graph.nodeVms.find((item) => item.id === node.id)
  if (!source) {
    return
  }
  await graph.moveNodeY(source, node.position.y)
}

function selectNode(node: BrainstormNodeVm): void {
  selectedNodeId.value = node.id
}

async function createNodeInColumn(column = BS_COLUMNS[0]): Promise<void> {
  const node = await graph.createNode(column)
  if (node) {
    selectedNodeId.value = node.id
  }
}

async function saveInspector(): Promise<void> {
  const node = selectedNode.value
  if (!node) {
    return
  }
  const title = inspectorTitle.value.trim()
  const body = inspectorBody.value.trim()
  if (title !== node.title || body !== (node.body ?? '')) {
    await graph.updateNodeText(node, { title, body })
  }
}

function onInspectorKeydown(event: KeyboardEvent): void {
  event.stopPropagation()
  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
    const target = event.currentTarget as HTMLElement
    target.blur()
    void saveInspector()
  }
}

function businessId(id: string): string {
  return id.split('_').at(-1) ?? id
}
</script>

<template>
  <div class="bs">
    <div class="bs-bar">
      <div class="bs-bar-left">
        <span class="kicker mono">INFERENCE</span>
        <span
          v-for="chip in laneChips"
          :key="chip.id"
          class="lane-chip"
          :class="chip.className"
        >
          <i />{{ chip.label }}<span class="count">{{ chip.count }}</span>
        </span>
      </div>
      <div class="bs-bar-right">
        <button class="btn btn-sm ghost">
          <Icon
            name="layers"
            :size="12"
          />
          关系层
        </button>
        <button
          class="btn btn-sm ghost"
          @click="suggestCluster"
        >
          <Icon
            name="sparkle"
            :size="12"
          />
          建议聚类
        </button>
        <button
          class="btn btn-sm ghost"
          @click="router.push('/generated')"
        >
          <Icon
            name="arrow"
            :size="12"
          />
          打开结果
        </button>
        <button
          class="btn primary btn-sm"
          @click="createNodeInColumn()"
        >
          <Icon
            name="plus"
            :size="12"
          />
          新增模块<span class="kbd">N</span>
        </button>
      </div>
    </div>

    <div class="bs-canvas">
      <VueFlow
        class="bs-vue-flow-surface"
        :nodes="flowNodes"
        :edges="flowEdges"
        :nodes-draggable="true"
        :nodes-connectable="true"
        :edges-updatable="true"
        :is-valid-connection="isValidConnection"
        :connection-mode="ConnectionMode.Strict"
        :default-viewport="defaultViewport"
        :min-zoom="1"
        :max-zoom="1"
        :pan-on-drag="true"
        :zoom-on-scroll="false"
        :zoom-on-pinch="false"
        :zoom-on-double-click="false"
        :prevent-scrolling="false"
        :auto-connect="false"
        no-pan-class-name="nopan"
        no-drag-class-name="nodrag"
        @connect="onConnect"
        @node-drag-stop="onNodeDragStop"
      >
        <template #zoom-pane>
          <div
            v-for="column in BS_COLUMNS"
            :key="`band-${column.id}`"
            class="bs-band"
            :class="column.id"
            :style="{ left: `${column.x - 10}px`, width: `${column.w + 20}px` }"
          />

          <div
            v-for="column in BS_COLUMNS"
            :key="`lane-${column.id}`"
            class="bs-lane"
            :class="column.id"
            :style="{ left: `${column.x}px`, top: '58px', width: `${column.w - 18}px` }"
          >
            <i />{{ column.label }}
          </div>

          <button
            v-for="column in BS_COLUMNS"
            :key="`add-${column.id}`"
            class="bs-add-slot nopan"
            :class="column.id"
            :style="{ left: `${column.x}px`, top: '88px', width: `${column.w}px` }"
            @pointerdown.stop
            @click.stop="createNodeInColumn(column)"
          >
            <Icon
              name="plus"
              :size="10"
            />
            {{ column.add }}
          </button>
        </template>

        <template #node-bs-module="{ data, connectable }">
          <BrainstormFlowNode
            :node="data.node"
            :connectable="Boolean(connectable)"
            :selected="data.node.id === selectedNodeId"
            @select="selectNode"
          />
        </template>

        <template #edge-bs-sankey="edgeProps">
          <BrainstormSankeyEdge v-bind="edgeProps" />
        </template>
      </VueFlow>

      <div
        v-if="showGoalPin"
        class="bs-goal-pin"
      >
        <div class="icn">
          <Icon
            name="flag"
            :size="11"
          />
        </div>
        <div class="txt">
          来自 01 的大目标 · <strong>降低 24h 内取消订单占比</strong>
          <span> · 先归纳，再生成 OKR / 需求 / 边界</span>
        </div>
        <span class="pill iris"><span class="dot" />材料 → 结构</span>
        <button
          class="bs-floating-close"
          aria-label="关闭目标浮窗"
          @click="showGoalPin = false"
        >
          <Icon
            name="x"
            :size="11"
          />
        </button>
      </div>

      <aside
        v-if="selectedNode"
        class="bs-inspector"
      >
        <div class="bs-inspector-head">
          <div>
            <span class="mono">NODE · {{ selectedNode.bid }}</span>
            <strong>{{ selectedNode.kind }}</strong>
          </div>
          <button
            class="bs-floating-close"
            aria-label="关闭节点详情"
            @click="selectedNodeId = null"
          >
            <Icon
              name="x"
              :size="11"
            />
          </button>
        </div>
        <label class="bs-inspector-field">
          <span>标题</span>
          <input
            v-model="inspectorTitle"
            class="nodrag nopan"
            @keydown="onInspectorKeydown"
            @blur="saveInspector"
          />
        </label>
        <label class="bs-inspector-field">
          <span>正文</span>
          <textarea
            v-model="inspectorBody"
            class="nodrag nopan"
            rows="7"
            @keydown="onInspectorKeydown"
            @blur="saveInspector"
          />
        </label>
        <div class="bs-inspector-meta">
          <span>{{ selectedNode.col }}</span>
          <span>{{ selectedLinks.length }} 条关系</span>
          <span>{{ selectedNode.state ?? 'active' }}</span>
        </div>
        <button
          v-if="selectedNode.col === 'demand'"
          class="btn btn-sm primary"
          @click="router.push(`/requirement/${selectedNode.bid}`)"
        >
          生成 02C
        </button>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.bs-vue-flow-surface {
  position: absolute;
  inset: 0;
  z-index: 2;
}

</style>
