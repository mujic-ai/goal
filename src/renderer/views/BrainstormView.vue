<script setup lang="ts">
import '@vue-flow/core/dist/style.css'
import { Mark } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { ConnectionMode, Position, useVueFlow, VueFlow } from '@vue-flow/core'
import type {
  Connection,
  CoordinateExtent,
  EdgeChange,
  Edge as VueFlowEdge,
  NodeChange,
  Node as VueFlowNode,
  NodeDragEvent,
  ViewportTransform,
} from '@vue-flow/core'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { richTextToHtml, richTextToPlainText } from '../../shared/rich-text'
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
const { dimensions, getViewport, setViewport } = useVueFlow('brainstorm-flow')
const columnRank = Object.fromEntries(BS_COLUMNS.map((column, index) => [column.id, index]))
const defaultViewport = { x: 0, y: 0, zoom: 1 }
const deleteKeyCode = ['Backspace', 'Delete']
const baseBoardLeft = BS_COLUMNS[0].x
const baseBoardRight = Math.max(...BS_COLUMNS.map((column) => column.x + column.w))
const baseBoardWidth = baseBoardRight - baseBoardLeft
const boardInsetX = 14
const minNodeHeight = 60
const maxNodeHeight = 520
const minCanvasBottom = 2_400
const canvasTailRoom = 900
const canvasBottom = computed(() => {
  const deepestNode = graph.nodeVms.reduce((max, node) => Math.max(max, node.y + node.h), 0)
  return Math.max(minCanvasBottom, deepestNode + canvasTailRoom, dimensions.value.height + canvasTailRoom)
})
const verticalTranslateExtent = computed<CoordinateExtent>(() => [
  [0, -canvasBottom.value],
  [Math.max(1, dimensions.value.width), canvasBottom.value],
])
const showGoalPin = ref(true)
const selectedNodeId = ref<string | null>(null)
const inspectorTitle = ref('')
const inspectorBody = ref('')
const draftNodeHeights = ref<Record<string, number>>({})
const resizingNode = ref<{
  id: string
  startClientY: number
  startHeight: number
} | null>(null)
const colorSwatches = [
  { id: 'iris', value: 'var(--iris-hi)', label: '紫' },
  { id: 'green', value: 'var(--green)', label: '绿' },
  { id: 'amber', value: 'var(--amber)', label: '黄' },
  { id: 'rose', value: 'var(--rose)', label: '红' },
]

const bodyEditor = useEditor({
  extensions: [
    StarterKit.configure({
      heading: false,
      horizontalRule: false,
      blockquote: false,
      bulletList: false,
      orderedList: false,
      codeBlock: false,
    }),
    textColorMark(),
    superscriptMark(),
    underlineStyleMark(),
  ],
  content: '',
  editorProps: {
    attributes: {
      'aria-label': '节点正文富文本编辑',
    },
  },
  onUpdate: ({ editor }) => {
    inspectorBody.value = normalizeRichContent(editor.getHTML())
  },
  onBlur: () => {
    void saveInspector()
  },
})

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
    .map((node) => ({
      id: businessId(node.id),
      title: node.title,
      body: richTextToPlainText(node.body),
    })),
)
const clusters = computed(() =>
  graph.nodes
    .filter((node) => node.col === 'cluster')
    .map((node) => ({ id: businessId(node.id), title: node.title })),
)
const canvasColumns = computed(() => {
  const canvasWidth = Math.max(
    dimensions.value.width || baseBoardRight + boardInsetX,
    baseBoardRight + boardInsetX,
  )
  const availableWidth = Math.max(baseBoardWidth, canvasWidth - boardInsetX * 2)
  const scale = availableWidth / baseBoardWidth

  return BS_COLUMNS.map((column) => ({
    ...column,
    w: Math.round(column.w * scale),
    x: Math.round(boardInsetX + (column.x - baseBoardLeft) * scale),
  }))
})
const canvasColumnById = computed(() =>
  Object.fromEntries(canvasColumns.value.map((column) => [column.id, column])),
)
const flowNodes = computed<VueFlowNode<BrainstormFlowNodeData>[]>(() =>
  graph.nodeVms.map((node) => {
    const column = canvasColumnById.value[node.col] ?? canvasColumns.value[0]
    const draftHeight = draftNodeHeights.value[node.id]
    const height = draftHeight ?? node.h
    const viewNode = { ...node, x: column.x, w: column.w, h: height, height }

    return {
      id: node.id,
      type: 'bs-module',
      position: { x: column.x, y: node.y },
      width: column.w,
      height,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      draggable: true,
      connectable: true,
      selectable: true,
      extent: [
        [column.x, 96],
        [column.x + column.w, canvasBottom.value],
      ],
      data: { node: viewNode },
    }
  }),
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
    inspectorBody.value = normalizeRichContent(richTextToHtml(node?.body))
    syncBodyEditor(node?.body ?? '')
  },
  { immediate: true },
)

watch(
  () => dimensions.value.width,
  (width) => {
    if (width > 0) {
      lockCurrentViewportX()
    }
  },
  { flush: 'post', immediate: true },
)

onMounted(async () => {
  await projects.refresh()
  let project = projects.currentProject
  if (!project) {
    project = await projects.create({
      name: '未命名项目',
      goal: null,
    })
  }
  await graph.load(project.id)
  seedCopilot()
})

onBeforeUnmount(() => {
  stopNodeResize()
  bodyEditor.value?.destroy()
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

function startNodeResize(node: BrainstormNodeVm, event: PointerEvent): void {
  resizingNode.value = {
    id: node.id,
    startClientY: event.clientY,
    startHeight: node.h,
  }
  draftNodeHeights.value = {
    ...draftNodeHeights.value,
    [node.id]: node.h,
  }
  window.addEventListener('pointermove', onNodeResizeMove)
  window.addEventListener('pointerup', finishNodeResize, { once: true })
}

function onNodeResizeMove(event: PointerEvent): void {
  const resizing = resizingNode.value
  if (!resizing) {
    return
  }
  const nextHeight = clampNodeHeight(resizing.startHeight + event.clientY - resizing.startClientY)
  draftNodeHeights.value = {
    ...draftNodeHeights.value,
    [resizing.id]: nextHeight,
  }
}

function finishNodeResize(): void {
  const resizing = resizingNode.value
  if (!resizing) {
    return
  }
  const height = draftNodeHeights.value[resizing.id] ?? resizing.startHeight
  stopNodeResize()
  void persistNodeHeight(resizing.id, height)
}

function stopNodeResize(): void {
  window.removeEventListener('pointermove', onNodeResizeMove)
  window.removeEventListener('pointerup', finishNodeResize)
  resizingNode.value = null
}

async function persistNodeHeight(nodeId: string, height: number): Promise<void> {
  const source = graph.nodeVms.find((item) => item.id === nodeId)
  if (source && height !== source.h) {
    await graph.resizeNodeHeight(source, height)
  }
  const nextDrafts = { ...draftNodeHeights.value }
  delete nextDrafts[nodeId]
  draftNodeHeights.value = nextDrafts
}

async function onNodesChange(changes: NodeChange[]): Promise<void> {
  const nodeIds = changes
    .filter((change) => change.type === 'remove')
    .map((change) => change.id)
    .filter((nodeId) => graph.nodes.some((node) => node.id === nodeId))

  if (nodeIds.length === 0) {
    return
  }
  if (selectedNodeId.value && nodeIds.includes(selectedNodeId.value)) {
    selectedNodeId.value = null
  }
  for (const nodeId of nodeIds) {
    await graph.deleteNode(nodeId)
  }
}

async function onEdgesChange(changes: EdgeChange[]): Promise<void> {
  const edgeIds = changes
    .filter((change) => change.type === 'remove')
    .map((change) => change.id)
    .filter((edgeId) => graph.edges.some((edge) => edge.id === edgeId))

  for (const edgeId of edgeIds) {
    await graph.deleteEdge(edgeId)
  }
}

function lockViewportX(viewport: ViewportTransform): void {
  if (Math.abs(viewport.x) < 0.5 && viewport.zoom === 1) {
    return
  }
  void setViewport({ x: 0, y: viewport.y, zoom: 1 }, { duration: 0 })
}

function lockCurrentViewportX(): void {
  lockViewportX(getViewport())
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
  const body = normalizeRichContent(bodyEditor.value?.getHTML() ?? inspectorBody.value)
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

function syncBodyEditor(body: string): void {
  const editor = bodyEditor.value
  if (!editor) {
    return
  }
  const html = richTextToHtml(body)
  if (normalizeRichContent(editor.getHTML()) === normalizeRichContent(html) && editor.isFocused) {
    return
  }
  editor.commands.setContent(html, { emitUpdate: false })
}

function toggleBold(): void {
  bodyEditor.value?.chain().focus().toggleBold().run()
}

function applyTextColor(color: string): void {
  bodyEditor.value?.chain().focus().setMark('textColor', { color }).run()
}

function toggleSuperscript(): void {
  bodyEditor.value?.chain().focus().toggleMark('superscript').run()
}

function toggleUnderlineStyle(style: 'solid' | 'dash'): void {
  bodyEditor.value?.chain().focus().toggleMark('underlineStyle', { variant: style }).run()
}

function isBodyMarkActive(name: string, attrs?: Record<string, unknown>): boolean {
  return bodyEditor.value?.isActive(name, attrs) ?? false
}

function normalizeRichContent(html: string): string {
  if (!richTextToPlainText(html)) {
    return ''
  }
  return html.trim()
}

function clampNodeHeight(value: number): number {
  return Math.min(maxNodeHeight, Math.max(minNodeHeight, Math.round(value)))
}

function businessId(id: string): string {
  return id.split('_').at(-1) ?? id
}

function textColorMark() {
  return Mark.create({
    name: 'textColor',
    addAttributes() {
      return {
        color: {
          default: null,
          parseHTML: (element) =>
            element.getAttribute('data-text-color') || element.style.color || null,
          renderHTML: (attributes) => {
            if (!attributes.color) {
              return {}
            }
            return {
              'data-text-color': attributes.color,
              style: `color: ${attributes.color}`,
            }
          },
        },
      }
    },
    parseHTML() {
      return [{ tag: 'span[data-text-color]' }, { style: 'color' }]
    },
    renderHTML({ HTMLAttributes }) {
      return ['span', HTMLAttributes, 0]
    },
  })
}

function superscriptMark() {
  return Mark.create({
    name: 'superscript',
    parseHTML() {
      return [{ tag: 'sup' }]
    },
    renderHTML({ HTMLAttributes }) {
      return ['sup', HTMLAttributes, 0]
    },
  })
}

function underlineStyleMark() {
  return Mark.create({
    name: 'underlineStyle',
    addAttributes() {
      return {
        variant: {
          default: 'solid',
          parseHTML: (element) => {
            const value = element.getAttribute('data-underline')
            return value === 'dash' ? 'dash' : 'solid'
          },
          renderHTML: () => ({}),
        },
      }
    },
    parseHTML() {
      return [{ tag: 'u' }, { tag: 'span[data-underline]' }]
    },
    renderHTML({ HTMLAttributes }) {
      const variant = HTMLAttributes.variant === 'dash' ? 'dash' : 'solid'
      const existingClass =
        typeof HTMLAttributes.class === 'string' ? ` ${HTMLAttributes.class}` : ''
      const rest = { ...HTMLAttributes }
      delete rest.variant
      return [
        'span',
        {
          ...rest,
          class: `bs-rich-underline bs-rich-underline-${variant}${existingClass}`,
          'data-underline': variant,
        },
        0,
      ]
    },
  })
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
      <div
        class="bs-fixed-bands"
        aria-hidden="true"
      >
        <div
          v-for="column in canvasColumns"
          :key="`band-${column.id}`"
          class="bs-band"
          :class="column.id"
          :style="{ left: `${column.x - 10}px`, width: `${column.w + 20}px` }"
        />
      </div>

      <div class="bs-fixed-lanes">
        <div
          v-for="column in canvasColumns"
          :key="`lane-${column.id}`"
          class="bs-lane"
          :class="column.id"
          :style="{ left: `${column.x}px`, top: '12px', width: `${column.w - 18}px` }"
        >
          <i />{{ column.label }}
        </div>

        <button
          v-for="column in canvasColumns"
          :key="`add-${column.id}`"
          class="bs-add-slot nopan"
          :class="column.id"
          :style="{ left: `${column.x}px`, top: '42px', width: `${column.w}px` }"
          @pointerdown.stop
          @click.stop="createNodeInColumn(column)"
        >
          <Icon
            name="plus"
            :size="10"
          />
          {{ column.add }}
        </button>
      </div>

      <VueFlow
        id="brainstorm-flow"
        class="bs-vue-flow-surface"
        :nodes="flowNodes"
        :edges="flowEdges"
        :nodes-draggable="true"
        :nodes-connectable="true"
        :edges-updatable="true"
        :is-valid-connection="isValidConnection"
        :connection-mode="ConnectionMode.Strict"
        :default-viewport="defaultViewport"
        :translate-extent="verticalTranslateExtent"
        :delete-key-code="deleteKeyCode"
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
        @nodes-change="onNodesChange"
        @edges-change="onEdgesChange"
        @node-drag-stop="onNodeDragStop"
        @pane-ready="lockCurrentViewportX"
        @viewport-change="lockViewportX"
        @viewport-change-end="lockViewportX"
      >
        <template #node-bs-module="{ data, connectable }">
          <BrainstormFlowNode
            :node="data.node"
            :connectable="Boolean(connectable)"
            :selected="data.node.id === selectedNodeId"
            @select="selectNode"
            @resize-start="startNodeResize"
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
          <div class="bs-formatbar nodrag nopan">
            <button
              type="button"
              class="bs-format-btn"
              :class="{ on: isBodyMarkActive('bold') }"
              title="加粗"
              @pointerdown.prevent
              @click="toggleBold"
            >
              B
            </button>
            <button
              v-for="swatch in colorSwatches"
              :key="swatch.id"
              type="button"
              class="bs-format-swatch"
              :class="{ on: isBodyMarkActive('textColor', { color: swatch.value }) }"
              :title="`文字颜色：${swatch.label}`"
              :style="{ color: swatch.value }"
              @pointerdown.prevent
              @click="applyTextColor(swatch.value)"
            >
              <i />
            </button>
            <button
              type="button"
              class="bs-format-btn"
              :class="{ on: isBodyMarkActive('superscript') }"
              title="上角标"
              @pointerdown.prevent
              @click="toggleSuperscript"
            >
              x²
            </button>
            <button
              type="button"
              class="bs-format-btn underline-solid"
              :class="{ on: isBodyMarkActive('underlineStyle', { variant: 'solid' }) }"
              title="实线下划线"
              @pointerdown.prevent
              @click="toggleUnderlineStyle('solid')"
            >
              U
            </button>
            <button
              type="button"
              class="bs-format-btn underline-dash"
              :class="{ on: isBodyMarkActive('underlineStyle', { variant: 'dash' }) }"
              title="虚线下划线"
              @pointerdown.prevent
              @click="toggleUnderlineStyle('dash')"
            >
              U
            </button>
          </div>
          <EditorContent
            v-if="bodyEditor"
            :editor="bodyEditor"
            class="bs-rich-editor nodrag nopan"
            @keydown.capture="onInspectorKeydown"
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
