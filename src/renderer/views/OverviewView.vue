<script setup lang="ts">
import '@vue-flow/core/dist/style.css'
import { VueFlow } from '@vue-flow/core'
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Icon from '../components/icons/Icon.vue'
import { useCopilotStore } from '../stores/copilot'
import { useOverviewStore } from '../stores/overview'
import { useProjectStore } from '../stores/project'
import type { OverviewSummary } from '../../shared/types/overview'

const STATION_W = 200
const STATION_H = 140
const POSITIONS = [
  { x: 33, y: 18 },
  { x: 263, y: 18 },
  { x: 493, y: 18 },
  { x: 33, y: 198 },
  { x: 263, y: 198 },
  { x: 493, y: 198 },
]
const RING_RADIUS = 11
const RING_C = 2 * Math.PI * RING_RADIUS

const router = useRouter()
const overview = useOverviewStore()
const projects = useProjectStore()
const copilot = useCopilotStore()

const summary = computed(() => overview.summary)
const segments = computed(() =>
  POSITIONS.slice(0, 5).map((from, index) => {
    const to = POSITIONS[index + 1]
    if (from.y === to.y) {
      return `M ${from.x + STATION_W} ${from.y + STATION_H / 2} L ${to.x} ${
        to.y + STATION_H / 2
      }`
    }
    const ax = from.x + STATION_W
    const ay = from.y + STATION_H / 2
    const bx = to.x
    const by = to.y + STATION_H / 2
    const midY = (ay + by) / 2
    return `M ${ax} ${ay} C ${ax + 60} ${ay}, ${ax + 60} ${midY}, ${
      (ax + bx) / 2
    } ${midY} S ${bx - 60} ${by}, ${bx} ${by}`
  }),
)
const youAt = computed(() => {
  const index = Math.max(
    summary.value?.stations.findIndex((station) => station.id === summary.value?.currentStage) ?? 0,
    0,
  )
  const position = POSITIONS[index] ?? POSITIONS[0]
  return {
    x: position.x + STATION_W / 2,
    y: position.y - 6,
  }
})
const flowNodes = computed(
  () =>
    summary.value?.stations.map((station, index) => ({
      id: station.id,
      position: POSITIONS[index] ?? { x: 0, y: 0 },
      data: { label: station.name },
    })) ?? [],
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
  await overview.fetch(project.id)
  seedCopilot(overview.summary)
})

function seedCopilot(nextSummary: OverviewSummary | null): void {
  copilot.boot('overview')
  copilot.setSelection(null)
  copilot.setStageContext('在 **全景图** · 我看着所有阶段', [
    '总结一下进度',
    '列出全部风险',
    '下一步该做什么',
  ])
  if (!nextSummary) {
    return
  }
  copilot.addAiMessage({
    id: 'overview-status-summary',
    stage: 'overview',
    body: `当前旅程进度 ${nextSummary.stats.journeyProgress}%，交付文档 ${nextSummary.stats.handoffReady}/3，阻断 ${nextSummary.stats.blockingIssues} 项。先看断链，再决定是否进入 06。`,
    suggestions: [
      {
        id: 'overview-trace-check',
        title: '跑一次追溯校验',
        tag: 'TRACE',
        body: '进入 06 后会重新计算 7 项 preflight，并把失败项写入全景图。',
        acceptLabel: '看合同',
        ignoreLabel: '稍后处理',
        writeOps: [],
      },
    ],
  })
}

function stationStyle(index: number) {
  const position = POSITIONS[index] ?? POSITIONS[0]
  return {
    left: `${position.x}px`,
    top: `${position.y}px`,
    width: `${STATION_W}px`,
  }
}

function stationRingColor(state: string): string {
  if (state === 'done') {
    return 'var(--green)'
  }
  if (state === 'warn') {
    return 'var(--amber)'
  }
  return 'var(--iris)'
}

function progressWidth(value: number): string {
  return `${Math.max(0, Math.min(value, 100))}%`
}

function blockerRoute(blocker: { route: string }): string {
  return blocker.route || '/ship'
}
</script>

<template>
  <div
    v-if="summary"
    class="ov"
  >
    <div class="ov-strip">
      <div class="stat iris">
        <div class="k">
          Project goal
        </div>
        <div
          class="v"
          style="align-items: flex-start; flex-direction: column; gap: 4px"
        >
          <div style="font-size: 13.5px; color: var(--ink-1); font-weight: 500; line-height: 1.35">
            {{ summary.stats.goal }}
          </div>
        </div>
        <div style="display: flex; gap: 6px">
          <span class="pill iris"><span class="dot" />已锁定</span>
          <span class="pill">{{ summary.stats.successCriteriaCount }} success criteria</span>
        </div>
      </div>
      <div class="stat">
        <div class="k">
          Journey progress
        </div>
        <div class="v">
          <span class="big">{{ summary.stats.journeyProgress }}</span><span class="u">% · 6 阶段</span>
        </div>
        <div class="bar">
          <i :style="{ width: progressWidth(summary.stats.journeyProgress) }" />
        </div>
      </div>
      <div class="stat warn">
        <div class="k">
          Blocking issues
        </div>
        <div class="v">
          <span class="big">{{ summary.stats.blockingIssues }}</span><span class="u">preflight · 待确认</span>
        </div>
        <div class="bar">
          <i :style="{ width: progressWidth(summary.stats.blockingIssues * 8) }" />
        </div>
      </div>
      <div class="stat">
        <div class="k">
          Handoff readiness
        </div>
        <div class="v">
          <span
            class="big"
            style="color: var(--ink-3)"
          >{{ summary.stats.handoffReady }} / 3</span><span class="u">文档已生成草案</span>
        </div>
        <div class="bar">
          <i :style="{ width: progressWidth((summary.stats.handoffReady / 3) * 100) }" />
        </div>
      </div>
    </div>

    <div class="ov-board">
      <div class="ov-board-head">
        <div class="ttl">
          需求澄清 → AI 实现交接 <small>CONSTELLATION</small>
        </div>
        <div class="legend">
          <span><i class="done" />已完成</span>
          <span><i class="now" />当前</span>
          <span><i class="warn" />有阻断</span>
          <span><i />待处理</span>
        </div>
      </div>

      <div class="ov-arc">
        <VueFlow
          class="ov-vue-flow-surface"
          :nodes="flowNodes"
          :edges="[]"
          :nodes-draggable="false"
          :nodes-connectable="false"
          :pan-on-drag="false"
          :zoom-on-scroll="false"
        />
        <svg
          class="ov-arc-svg"
          viewBox="0 0 726 374"
          preserveAspectRatio="none"
          style="width: 100%; height: 100%"
        >
          <defs>
            <linearGradient
              id="flowGrad"
              x1="0"
              y1="0"
              x2="1"
              y2="1"
            >
              <stop
                offset="0"
                stop-color="oklch(0.78 0.13 160)"
                stop-opacity="0.7"
              />
              <stop
                offset="0.18"
                stop-color="oklch(0.74 0.15 268)"
                stop-opacity="0.85"
              />
              <stop
                offset="0.55"
                stop-color="oklch(0.74 0.15 268)"
                stop-opacity="0.45"
              />
              <stop
                offset="1"
                stop-color="oklch(0.74 0.15 268)"
                stop-opacity="0.22"
              />
            </linearGradient>
          </defs>
          <path
            v-for="(segment, index) in segments"
            :key="segment"
            :d="segment"
            :stroke="index === 0 ? 'oklch(0.78 0.13 160 / 0.7)' : 'url(#flowGrad)'"
            :stroke-width="index === 0 ? 2.2 : 1.6"
            fill="none"
            :stroke-dasharray="index === 0 ? '0' : '2 6'"
            stroke-linecap="round"
          />
          <circle
            v-for="(_, index) in segments"
            :key="`tip-${index}`"
            :cx="POSITIONS[index + 1].x - (POSITIONS[index].y !== POSITIONS[index + 1].y ? 0 : 4)"
            :cy="POSITIONS[index + 1].y + STATION_H / 2"
            r="3"
            fill="var(--iris)"
            opacity="0.85"
          />
        </svg>

        <button
          v-for="(station, index) in summary.stations"
          :key="station.id"
          class="station"
          :class="station.state"
          :style="stationStyle(index)"
          @click="router.push(station.path)"
        >
          <div class="head">
            <div class="meta">
              <div class="no">
                {{ station.no }} · {{ station.short }}
              </div>
              <h4>{{ station.name }}</h4>
            </div>
            <div class="ring">
              <svg
                width="28"
                height="28"
              >
                <circle
                  cx="14"
                  cy="14"
                  :r="RING_RADIUS"
                  fill="none"
                  stroke="var(--line-soft)"
                  stroke-width="2.5"
                />
                <circle
                  cx="14"
                  cy="14"
                  :r="RING_RADIUS"
                  fill="none"
                  :stroke="stationRingColor(station.state)"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  :stroke-dasharray="RING_C"
                  :stroke-dashoffset="RING_C * (1 - station.progress / 100)"
                />
              </svg>
              <div class="pct">
                {{ station.progress }}
              </div>
            </div>
          </div>
          <div class="desc">
            {{ station.summary }}
          </div>
          <div class="meta-row">
            <span class="pill">{{ station.cards }} 卡片</span>
            <span
              v-if="station.blocked > 0"
              class="pill amber"
            ><span class="dot" />{{ station.blocked }} 阻断</span>
            <span
              v-if="station.state === 'done'"
              class="pill green"
            ><span class="dot" />已完成</span>
            <span
              v-if="station.state === 'todo'"
              class="pill"
              style="opacity: 0.7"
            >待启动</span>
          </div>
        </button>

        <div
          class="you-marker"
          :style="{ left: `${youAt.x}px`, top: `${youAt.y}px` }"
        >
          <div class="ping" />
          <div class="label">
            YOU ARE HERE
          </div>
        </div>
      </div>

      <div class="ov-bottom">
        <div class="ov-blockers">
          <div class="ov-blockers-head">
            <h4><span class="dot" />交付前还要收束</h4>
            <span class="kicker mono">{{ summary.blockers.length }} ITEMS</span>
          </div>
          <div class="blocker-list">
            <div
              v-for="blocker in summary.blockers"
              :key="blocker.id"
              class="blocker-item"
            >
              <div class="stage-tag">
                {{ blocker.stageNo }}
              </div>
              <div class="ttl">
                {{ blocker.title }}
                <small>{{ blocker.detail }}</small>
              </div>
              <button
                class="go"
                @click="router.push(blockerRoute(blocker))"
              >
                <Icon
                  name="arrow"
                  :size="11"
                />
                看{{ blocker.stageName }}
              </button>
            </div>
          </div>
        </div>

        <div class="ov-delivery">
          <span class="kicker mono"><Icon
            name="ship"
            :size="10"
          /> 06 · DESTINATION</span>
          <h4>AI 实现交接</h4>
          <div class="files">
            <div
              v-for="file in summary.deliverables"
              :key="file.kind"
              class="file"
            >
              <Icon
                name="doc"
                :size="11"
              />
              {{ file.filename }} <span class="dim">{{ file.status }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ov-vue-flow-surface {
  position: absolute;
  inset: 0;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.ov-arc {
  min-height: 374px;
}

.station {
  appearance: none;
  cursor: pointer;
  font: inherit;
  text-align: left;
}

.blocker-item .go {
  appearance: none;
  background: transparent;
  border: 0;
  color: inherit;
  cursor: pointer;
  font: inherit;
  padding: 0;
  text-align: left;
}
</style>
