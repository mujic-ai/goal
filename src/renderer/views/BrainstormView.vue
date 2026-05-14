<script setup lang="ts">
import '@vue-flow/core/dist/style.css'
import { VueFlow } from '@vue-flow/core'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Icon from '../components/icons/Icon.vue'
import { BS_COLUMNS, type BrainstormNodeVm, useBrainstormStore } from '../stores/brainstorm'
import { useCopilotStore } from '../stores/copilot'
import { useProjectStore } from '../stores/project'

const graph = useBrainstormStore()
const projects = useProjectStore()
const copilot = useCopilotStore()
const router = useRouter()
const dragPreview = reactive<Record<string, number>>({})
const dragging = ref<{
  node: BrainstormNodeVm
  pointerY: number
  y: number
} | null>(null)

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

function startDrag(event: PointerEvent, node: BrainstormNodeVm): void {
  if (event.button !== 0) {
    return
  }
  dragging.value = {
    node,
    pointerY: event.clientY,
    y: nodeTop(node),
  }
  window.addEventListener('pointermove', onDragMove)
  window.addEventListener('pointerup', onDragEnd, { once: true })
}

function onDragMove(event: PointerEvent): void {
  if (!dragging.value) {
    return
  }
  const nextY = Math.max(96, dragging.value.y + event.clientY - dragging.value.pointerY)
  dragPreview[dragging.value.node.id] = nextY
}

function onDragEnd(): void {
  if (!dragging.value) {
    return
  }
  const node = dragging.value.node
  const nextY = dragPreview[node.id] ?? node.y
  dragging.value = null
  removeDragListeners()
  void graph.moveNodeY(node, nextY).finally(() => {
    delete dragPreview[node.id]
  })
}

function removeDragListeners(): void {
  window.removeEventListener('pointermove', onDragMove)
}

function nodeTop(node: BrainstormNodeVm): number {
  return dragPreview[node.id] ?? node.y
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
          class="btn primary btn-sm"
          @click="graph.createNode(BS_COLUMNS[0])"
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
        :nodes="[]"
        :edges="[]"
        :nodes-draggable="false"
        :pan-on-drag="false"
        :zoom-on-scroll="false"
        :zoom-on-pinch="false"
        :zoom-on-double-click="false"
        :prevent-scrolling="false"
      />

      <div class="bs-goal-pin">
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
      </div>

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
        class="bs-add-slot"
        :class="column.id"
        :style="{ left: `${column.x}px`, top: '88px', width: `${column.w}px` }"
        @click="graph.createNode(column)"
      >
        <Icon
          name="plus"
          :size="10"
        />
        {{ column.add }}
      </button>

      <svg
        class="bs-sankey-svg"
        viewBox="0 0 824 680"
        preserveAspectRatio="none"
      >
        <path
          v-for="edge in graph.edgeVms"
          :key="edge.id"
          class="bs-flow-link"
          :class="edge.toneClass"
          :d="edge.path"
          :stroke-width="edge.weight"
          fill="none"
        />
      </svg>

      <div
        v-for="node in graph.nodeVms"
        :key="node.id"
        class="bs-flow-node"
        :class="node.toneClass"
        :style="{
          left: `${node.x}px`,
          top: `${nodeTop(node)}px`,
          width: `${node.w}px`,
          minHeight: `${node.h}px`,
        }"
        @pointerdown="startDrag($event, node)"
      >
        <div class="bs-node-id">
          {{ node.bid }}
        </div>
        <h4>{{ node.title }}</h4>
        <p>{{ node.body }}</p>
        <div
          v-if="node.col === 'goal'"
          class="bs-node-action"
        >
          纳入 O 树
        </div>
        <div
          v-if="node.col === 'demand'"
          class="bs-node-action"
        >
          生成 02C
        </div>
      </div>

      <div class="bs-output-dock">
        <div
          v-for="item in graph.outputCounts"
          :key="item.id"
          class="bs-output-pill"
        >
          <span>{{ item.id }}</span>
          <strong>{{ item.value }}</strong>
          <em>{{ item.label }}</em>
          <small>{{ item.hint }}</small>
        </div>
        <button
          class="bs-output-open"
          @click="router.push('/generated')"
        >
          <Icon
            name="arrow"
            :size="11"
          />
          打开生成结果
        </button>
      </div>

      <div class="bs-rule-card">
        <div class="bs-rule-title">
          <Icon
            name="rule"
            :size="12"
          />
          工作台规则
        </div>
        <p>用户先丢材料、聚类、命名目标；系统再把目标、KR、NG、需求自动编成可追溯结构。目标树是输出，不是入口。</p>
      </div>

      <div class="bs-minimap">
        <div class="mm-title">
          MAP · 侦探面板
        </div>
        <div class="mm-canvas">
          <div
            class="mm-thread ready"
            style="top: 20%"
          />
          <div
            class="mm-thread blocked"
            style="top: 43%"
          />
          <div
            class="mm-thread explore"
            style="top: 66%"
          />
          <div
            class="mm-view"
            style="left: 4%; top: 8%; width: 92%; height: 84%"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bs-vue-flow-surface {
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
}

.bs-flow-node {
  cursor: grab;
  user-select: none;
}

.bs-flow-node:active {
  cursor: grabbing;
}

.bs-minimap {
  pointer-events: none;
}
</style>
