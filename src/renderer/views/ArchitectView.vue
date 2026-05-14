<script setup lang="ts">
import '@vue-flow/core/dist/style.css'
import { VueFlow } from '@vue-flow/core'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { applyOps } from '../api/ops'
import { checkPreflightStage } from '../api/preflight'
import Icon from '../components/icons/Icon.vue'
import {
  STRUCTURE_NODE_KINDS,
  type StructureNodeVm,
  useArchitectStore,
} from '../stores/architect'
import { useCopilotStore } from '../stores/copilot'
import { useProjectStore } from '../stores/project'
import type { StructureKind } from '../../shared/types/architect'

const graph = useArchitectStore()
const projects = useProjectStore()
const copilot = useCopilotStore()
const router = useRouter()
const dragging = ref<{
  node: StructureNodeVm
  pointerX: number
  pointerY: number
  x: number
  y: number
} | null>(null)
const dragPreview = ref<Record<string, { x: number; y: number }>>({})
const activePaletteKind = ref<StructureKind | null>(null)

const flowNodes = computed(() =>
  graph.nodeVms.map((node) => ({
    id: node.id,
    position: { x: node.pos_x, y: node.pos_y },
    data: { label: node.title },
  })),
)
const flowEdges = computed(() =>
  graph.edges.map((edge) => ({
    id: edge.id,
    source: edge.from_node,
    target: edge.to_node,
    label: edge.label ?? '',
  })),
)
const contextLine = computed(
  () =>
    `在 **画结构** · ${graph.nodes.length} 节点 · ${
      graph.boundNodeCount === graph.nodes.length ? '全部绑定需求合同' : `${graph.boundNodeCount} 个已绑定`
    }`,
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

onBeforeUnmount(() => {
  removeDragListeners()
})

function seedCopilot(): void {
  copilot.setStageContext(contextLine.value, ['从合同再生成', '查需求绑定', '列接口列表'])
  copilot.addAiMessage({
    id: 'architect-trace-seed',
    stage: 'architect',
    body: '我根据 02b/03 锁定的需求合同自动建好了一版骨架。现在每个结构对象都先绑定需求合同，再落到具体决策。',
    suggestions: [
      {
        id: 'architect-trace-r1',
        title: 'REQ-1 已覆盖前后端',
        tag: 'TRACE',
        body: 'D3 已落到 POST /orders/:id/cancel-preview；05 的 R1 预览请求会引用同一个接口。',
        acceptLabel: '看 05 动线',
        ignoreLabel: '看来源束',
      },
      {
        id: 'architect-sync-r2',
        title: 'REQ-2 要同步到前端状态',
        tag: 'SUGGEST',
        body: 'when first cancel in window 属于 REQ-2 的真实用户保护，不应只写在后端规则里；05 的 VIP/免罚状态也要同源绑定。',
        acceptLabel: '同步到动线',
        ignoreLabel: '只改结构',
        writeOps: projects.currentProjectId
          ? [
              {
                kind: 'page_node.upsert',
                table: 'page_nodes',
                data: {
                  id: `SB_${projects.currentProjectId}_VIP_WAIVER`,
                  project_id: projects.currentProjectId,
                  kind: 'state',
                  title: 'VIP / 首次免罚状态',
                  caption: 'REQ-2 同源状态占位',
                  meta: JSON.stringify({ from: 'architect-sync-r2' }),
                  pos_x: 560,
                  pos_y: 320,
                  mini_ui: null,
                  selected: 0,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                  version: 1,
                  deleted_at: null,
                },
              },
              {
                kind: 'page_req_binding.upsert',
                table: 'page_req_bindings',
                data: {
                  page_node_id: `SB_${projects.currentProjectId}_VIP_WAIVER`,
                  req_id: 'REQ-2',
                  contract: '来自 04 FeeRule 的真实用户保护约束。',
                },
              },
            ]
          : [],
      },
    ],
  })
}

async function regenerateFromContract(): Promise<void> {
  await graph.regenerateFromContract()
  copilot.setStageContext(contextLine.value, ['从合同再生成', '查需求绑定', '列接口列表'])
  await copilot.ask({
    body: '请按当前需求合同重新检查结构骨架。',
    template: 'architect/from-contract',
    vars: {
      requirements: graph.requirements,
      nodes: graph.nodeVms.map((node) => ({
        id: node.bid,
        kind: node.kind,
        title: node.title,
        req: node.boundReq,
      })),
    },
    stage: 'architect',
  })
}

async function runTraceCheck(): Promise<void> {
  await copilot.ask({
    body: '检查结构节点和需求绑定是否遗漏。',
    template: 'architect/trace-check',
    vars: {
      requirements: graph.requirements,
      nodes: graph.nodeVms.map((node) => ({
        id: node.bid,
        kind: node.kind,
        title: node.title,
        req: node.boundReq,
      })),
      bindings: graph.boundNodeCount,
    },
    stage: 'architect',
  })
}

async function advance(): Promise<void> {
  graph.setBlocker('')
  if (!projects.currentProjectId) {
    graph.setBlocker('项目尚未加载完成。')
    return
  }
  if (!graph.canAdvance) {
    graph.setBlocker(graph.validationError)
    copilot.addAiMessage({
      id: `architect-preflight-${Date.now()}`,
      stage: 'architect',
      body: `进入 05 前校验未通过：${graph.validationError}`,
      suggestions: [
        {
          id: 'architect-preflight-blocker',
          title: '结构推进条件不足',
          tag: 'PREFLIGHT',
          body: graph.validationError,
          acceptLabel: '定位问题',
          ignoreLabel: '稍后处理',
        },
      ],
    })
    return
  }
  const report = await checkPreflightStage({
    projectId: projects.currentProjectId,
    stageId: 'architect',
  })
  if (report.status === 'blockers') {
    graph.setBlocker(formatStageBlockers(report.blockers))
    copilot.addAiMessage({
      id: `architect-preflight-${Date.now()}`,
      stage: 'architect',
      body: `进入 05 前校验未通过：${formatStageBlockers(report.blockers)}`,
      suggestions: [
        {
          id: 'architect-preflight-blocker',
          title: '结构推进条件不足',
          tag: 'PREFLIGHT',
          body: formatStageBlockers(report.blockers),
          acceptLabel: '定位问题',
          ignoreLabel: '稍后处理',
        },
      ],
    })
    return
  }
  await applyOps({
    projectId: projects.currentProjectId,
    writeOps: [
      {
        kind: 'project.update',
        table: 'projects',
        key: projects.currentProjectId,
        patch: { current_stage: 'storyboard' },
      },
    ],
  })
  await router.push('/storyboard')
}

function formatStageBlockers(blockers: { message: string }[]): string {
  return blockers.map((item) => item.message).join('；') || 'Preflight 未通过。'
}

function startDrag(event: PointerEvent, node: StructureNodeVm): void {
  if (event.button !== 0) {
    return
  }
  graph.selectNode(node.id)
  dragging.value = {
    node,
    pointerX: event.clientX,
    pointerY: event.clientY,
    x: nodeX(node),
    y: nodeY(node),
  }
  window.addEventListener('pointermove', onDragMove)
  window.addEventListener('pointerup', onDragEnd, { once: true })
}

function onDragMove(event: PointerEvent): void {
  const state = dragging.value
  if (!state) {
    return
  }
  dragPreview.value = {
    ...dragPreview.value,
    [state.node.id]: {
      x: Math.max(10, state.x + event.clientX - state.pointerX),
      y: Math.max(76, state.y + event.clientY - state.pointerY),
    },
  }
}

function onDragEnd(): void {
  const state = dragging.value
  dragging.value = null
  removeDragListeners()
  if (!state) {
    return
  }
  const nextPosition = dragPreview.value[state.node.id] ?? {
    x: state.node.pos_x,
    y: state.node.pos_y,
  }
  void graph.moveNode(state.node, nextPosition.x, nextPosition.y).finally(() => {
    const next = { ...dragPreview.value }
    delete next[state.node.id]
    dragPreview.value = next
  })
}

function removeDragListeners(): void {
  window.removeEventListener('pointermove', onDragMove)
}

function nodeX(node: StructureNodeVm): number {
  return dragPreview.value[node.id]?.x ?? node.pos_x
}

function nodeY(node: StructureNodeVm): number {
  return dragPreview.value[node.id]?.y ?? node.pos_y
}

function onPaletteDragStart(event: DragEvent, kind: StructureKind): void {
  activePaletteKind.value = kind
  event.dataTransfer?.setData('text/plain', kind)
}

async function onCanvasDrop(event: DragEvent): Promise<void> {
  const kind = readDropKind(event)
  if (!kind) {
    return
  }
  await graph.createNode(kind, event.offsetX, event.offsetY)
}

function readDropKind(event: DragEvent): StructureKind | null {
  const raw = event.dataTransfer?.getData('text/plain') || activePaletteKind.value
  return raw === 'table' || raw === 'service' || raw === 'api' || raw === 'event' || raw === 'rule'
    ? raw
    : null
}
</script>

<template>
  <div class="ar">
    <div class="ar-toolbar">
      <div class="palette">
        <span class="kicker mono">PALETTE</span>
        <span
          v-for="kind in STRUCTURE_NODE_KINDS"
          :key="kind.id"
          class="chip"
          :class="kind.id"
          draggable="true"
          @click="graph.createNode(kind.id)"
          @dragstart="onPaletteDragStart($event, kind.id)"
        >
          <Icon
            :name="kind.icon"
            :size="11"
          />
          {{ kind.label }}
        </span>
        <span style="width: 1px; height: 22px; background: var(--line-soft); margin: 0 6px" />
        <button
          class="btn btn-sm"
          @click="regenerateFromContract"
        >
          <Icon
            name="sparkle"
            :size="11"
          />
          从需求合同生成
        </button>
      </div>
      <div class="row gap-2">
        <button
          class="btn btn-sm ghost"
          @click="runTraceCheck"
        >
          <Icon
            name="link"
            :size="11"
          />
          关系连接
        </button>
        <button
          class="btn btn-sm"
          @click="graph.autoLayout"
        >
          <Icon
            name="grid"
            :size="11"
          />
          自动布局
        </button>
        <button
          class="btn btn-sm primary"
          @click="advance"
        >
          <Icon
            name="arrow"
            :size="13"
          />
          进入 05
        </button>
      </div>
    </div>

    <div
      class="ar-canvas"
      @dragover.prevent
      @drop.prevent="onCanvasDrop"
    >
      <VueFlow
        class="ar-vue-flow-surface"
        :nodes="flowNodes"
        :edges="flowEdges"
        :nodes-draggable="false"
        :pan-on-drag="false"
        :zoom-on-scroll="false"
        :zoom-on-pinch="false"
        :zoom-on-double-click="false"
        :prevent-scrolling="false"
      />

      <div class="ar-trace-bar">
        <span class="lbl">REQ ANCHORS</span>
        <span
          v-for="anchor in graph.requirements"
          :key="anchor.id"
          class="req"
          :class="{ dim: !anchor.output }"
        >
          <span class="id">{{ anchor.id }}</span>
          <span class="copy">{{ anchor.title }}</span>
          <span class="out">{{ anchor.output || anchor.source }}</span>
        </span>
        <span style="flex: 1" />
        <span class="kicker mono">{{ graph.boundNodeCount }} / {{ graph.nodes.length }} 结构对象已绑定</span>
      </div>

      <svg
        class="ar-svg"
        viewBox="0 0 824 760"
        preserveAspectRatio="none"
      >
        <defs>
          <marker
            id="arrR"
            viewBox="0 0 8 8"
            refX="6"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path
              d="M 0 0 L 8 4 L 0 8 Z"
              fill="currentColor"
            />
          </marker>
        </defs>
        <g
          v-for="edge in graph.edgeVms"
          :key="edge.id"
          :style="{ color: edge.color }"
        >
          <path
            :d="edge.path"
            :stroke="edge.color"
            stroke-width="1.5"
            fill="none"
            marker-end="url(#arrR)"
          />
        </g>
      </svg>

      <span
        v-for="edge in graph.edgeVms"
        :key="`${edge.id}-label`"
        class="ar-edge-label"
        :style="{ left: `${edge.labelX}px`, top: `${edge.labelY}px` }"
      >
        {{ edge.label }}
      </span>

      <div
        v-for="node in graph.nodeVms"
        :key="node.id"
        class="ar-node"
        :class="[node.kind, { selected: graph.selectedNodeId === node.id }]"
        :style="{ left: `${nodeX(node)}px`, top: `${nodeY(node)}px`, width: '220px' }"
        @click="graph.selectNode(node.id)"
        @pointerdown="startDrag($event, node)"
      >
        <div class="nhead">
          <div class="left">
            <div class="ico">
              <Icon
                :name="graph.iconForKind(node.kind)"
                :size="10"
              />
            </div>
            {{ node.kind }}
          </div>
          <span>{{ node.idTail }}</span>
        </div>
        <div class="nbody">
          <h4>{{ node.title }}</h4>
          <p class="desc">
            {{ node.description }}
          </p>
          <div class="fields">
            <div
              v-for="(field, index) in node.fieldRows.slice(0, 4)"
              :key="`${node.id}-field-${index}`"
            >
              <span>{{ field.name }}</span>
              <span
                v-if="field.type"
                class="ftype"
              >
                {{ field.type }}
              </span>
            </div>
          </div>
          <div
            class="trace"
            :class="{ missing: !node.boundReq }"
          >
            <template v-if="node.boundReq">
              BOUND ·
              <span class="from req-id">{{ node.boundReq }}</span>
              <span class="from decision-id">{{ node.decisionIds.join('+') }}</span>
            </template>
            <template v-else>
              未连回需求合同
            </template>
          </div>
        </div>
      </div>

      <div
        v-if="graph.blocker"
        class="ar-blocker"
      >
        <Icon
          name="warn"
          :size="12"
        />
        {{ graph.blocker }}
      </div>

      <div class="ar-floating zoom">
        <button class="ar-fab">
          <Icon
            name="x"
            :size="11"
          />
        </button>
        <button class="ar-fab">
          <span class="zoom-val">82%</span>
        </button>
        <button class="ar-fab">
          <Icon
            name="plus"
            :size="11"
          />
        </button>
      </div>
      <div class="ar-floating layers">
        <button class="ar-fab on">
          <Icon
            name="link"
            :size="11"
          />
          显示关系
        </button>
        <button class="ar-fab">
          <Icon
            name="filter"
            :size="11"
          />
          按层
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ar-vue-flow-surface {
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
}

.ar-node {
  user-select: none;
}

.ar-node:active {
  cursor: grabbing;
}

.ar-blocker {
  position: absolute;
  right: 18px;
  top: 52px;
  z-index: 6;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 10px;
  border-radius: var(--r-md);
  background: oklch(0.32 0.07 75 / 0.4);
  border: 1px solid oklch(0.45 0.1 75);
  color: var(--amber);
  font: 500 11px var(--font-sans);
}
</style>
