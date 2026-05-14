<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Icon from '../components/icons/Icon.vue'
import { listData } from '../api/data'
import { applyOps } from '../api/ops'
import { checkPreflightStage } from '../api/preflight'
import { useCopilotStore } from '../stores/copilot'
import { useProjectStore } from '../stores/project'

type DemandDecision = {
  id: string
  title: string
  state: 'ready' | 'blocked' | 'later'
  priority: string
  imp: number
  urg: number
  conclusion: string
  demand: string
  sources: string[]
}

const METHOD_TABS = [
  { id: 'requirement', label: '需求：重要性 × 紧急性' },
  { id: 'question', label: '疑问：风险 × 验证成本' },
  { id: 'constraint', label: 'NG：硬度 × 可协商' },
  { id: 'goal', label: '目标：置信度 × 依赖' },
]

const SHARED_SOURCES = [
  { id: 'C2', title: 'VIP 保留无门槛取消', binds: ['R1', 'R3'], kind: 'constraint' },
  { id: 'S4', title: '优惠券冲动下单', binds: ['R1', 'R3'], kind: 'scenario' },
  { id: 'Q1', title: '目标用户是否含羊毛党', binds: ['R1'], kind: 'question' },
]

const router = useRouter()
const projects = useProjectStore()
const copilot = useCopilotStore()
const activeMethod = ref('requirement')
const demands = ref<DemandDecision[]>([])
const dragState = ref<{
  id: string
  startX: number
  startY: number
  imp: number
  urg: number
  frame: DOMRect
} | null>(null)
const matrixFrame = ref<HTMLElement | null>(null)
const blocker = ref('')
const locking = ref(false)
const positions = reactive<Record<string, { imp: number; urg: number }>>({})

const readyCount = computed(() => demands.value.filter((item) => item.state === 'ready').length)

onMounted(async () => {
  await projects.refresh()
  await loadDemands()
  copilot.setStageContext(`**复核 02 输出** · ${demands.value.length} 个需求候选`, [])
  copilot.addAiMessage({
    id: 'decide-review-seed',
    stage: 'decide',
    body: '这里只做取舍、优先级和交付锁定，不再产生新结论。锁定后我会把需求合同写成标准句式。',
    suggestions: [
      {
        id: 'decide-shared-source-c2',
        title: 'VIP 约束不属于单一需求',
        tag: 'TRACE',
        body: 'C2 同时约束 R1 与 R3，应该作为共享来源复用，而不是复制成两条相似约束。',
        acceptLabel: '复用',
        ignoreLabel: '拆分',
      },
    ],
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onDragMove)
})

async function loadDemands(): Promise<void> {
  const drafts = (await listData({ repo: 'requirement_drafts' })) as Record<string, unknown>[]
  const savedPositions = (await listData({ repo: 'config_entries' })) as Record<string, unknown>[]
  for (const item of savedPositions) {
    const key = String(item.key ?? '')
    if (key.startsWith('decide.position.')) {
      positions[key.replace('decide.position.', '')] = parsePosition(String(item.value ?? '{}'))
    }
  }
  demands.value = normalizeDemandDrafts(drafts)
}

function startDrag(event: PointerEvent, item: DemandDecision): void {
  const frame = matrixFrame.value?.getBoundingClientRect()
  if (!frame || event.button !== 0) {
    return
  }
  dragState.value = {
    id: item.id,
    startX: event.clientX,
    startY: event.clientY,
    imp: item.imp,
    urg: item.urg,
    frame,
  }
  window.addEventListener('pointermove', onDragMove)
  window.addEventListener('pointerup', onDragEnd, { once: true })
}

function onDragMove(event: PointerEvent): void {
  const state = dragState.value
  if (!state) {
    return
  }
  const item = demands.value.find((demand) => demand.id === state.id)
  if (!item) {
    return
  }
  const deltaUrg = ((event.clientX - state.startX) / state.frame.width) * 100
  const deltaImp = (-(event.clientY - state.startY) / state.frame.height) * 100
  item.urg = clamp(state.urg + deltaUrg, 22, 78)
  item.imp = clamp(state.imp + deltaImp, 24, 82)
}

function onDragEnd(): void {
  const state = dragState.value
  dragState.value = null
  window.removeEventListener('pointermove', onDragMove)
  if (!state || !projects.currentProjectId) {
    return
  }
  const item = demands.value.find((demand) => demand.id === state.id)
  if (!item) {
    return
  }
  positions[item.id] = { imp: item.imp, urg: item.urg }
  void applyOps({
    projectId: projects.currentProjectId,
    writeOps: [
      {
        kind: 'config_entry.upsert',
        table: 'config_entries',
        data: {
          key: `decide.position.${item.id}`,
          value: JSON.stringify({ imp: Math.round(item.imp), urg: Math.round(item.urg) }),
          updated_at: new Date().toISOString(),
        },
      },
    ],
  })
}

async function addCandidate(): Promise<void> {
  const nextId = `R${demands.value.length + 1}`
  demands.value.push({
    id: nextId,
    title: '补充需求候选',
    state: 'later',
    priority: 'P2',
    imp: 50,
    urg: 50,
    conclusion: '需要回到 02 补来源',
    demand: '补充需求候选',
    sources: ['ADD'],
  })
}

async function lockContract(): Promise<void> {
  blocker.value = ''
  if (!projects.currentProjectId) {
    blocker.value = '项目尚未加载完成。'
    return
  }
  if (readyCount.value < 1) {
    blocker.value = '至少需要 1 条 ready 需求才能锁定合同。'
    return
  }
  locking.value = true
  const now = new Date().toISOString()
  const writeOps = []
  for (const [index, item] of demands.value.entries()) {
    const reqId = `REQ-${index + 1}`
    writeOps.push({
      kind: 'requirement.upsert',
      table: 'requirements',
      data: {
        id: reqId,
        project_id: projects.currentProjectId,
        draft_id: item.id,
        title: item.title,
        conclusion: item.conclusion,
        demand: `为了降低 24h 内取消订单占比，在 ${item.sources.join(' / ')} 场景中，需要${item.demand}，因为${item.conclusion}。`,
        priority: item.priority.split(' ')[0],
        state: item.state === 'ready' ? 'ready' : item.state,
        importance: Math.round(item.imp),
        urgency: Math.round(item.urg),
        axis_method: activeMethod.value,
        locked_at: now,
        created_at: now,
        updated_at: now,
        version: 1,
        deleted_at: null,
      },
    })
    writeOps.push({
      kind: 'requirement_draft.update',
      table: 'requirement_drafts',
      key: item.id,
      patch: { status: 'locked', updated_at: now },
    })
    for (const source of item.sources) {
      writeOps.push({
        kind: 'req_source.upsert',
        table: 'req_sources',
        data: {
          req_id: reqId,
          source_id: source,
          source_kind: sourceTone(source),
          is_shared: source === 'C2' || source === 'S4' ? 1 : 0,
        },
      })
    }
  }
  writeOps.push({
    kind: 'decision.upsert',
    table: 'decisions',
    data: {
      id: 'D1',
      project_id: projects.currentProjectId,
      title: '锁定 03 需求合同',
      body: '评审阶段已将 ready/blocked/later 需求及其来源链写入合同。',
      created_at: now,
      updated_at: now,
    },
  })
  try {
    await applyOps({ projectId: projects.currentProjectId, writeOps })
    const report = await checkPreflightStage({
      projectId: projects.currentProjectId,
      stageId: 'decide',
    })
    if (report.status === 'blockers') {
      blocker.value = formatStageBlockers(report.blockers)
      return
    }
    await applyOps({
      projectId: projects.currentProjectId,
      writeOps: [
        {
          kind: 'project.update',
          table: 'projects',
          key: projects.currentProjectId,
          patch: { current_stage: 'architect' },
        },
      ],
    })
    await router.push('/architect')
  } finally {
    locking.value = false
  }
}

function formatStageBlockers(blockers: { message: string }[]): string {
  return blockers.map((item) => item.message).join('；') || 'Preflight 未通过。'
}

function cardXPos(urg: number): string {
  return `${clamp(urg, 22, 78)}%`
}

function cardYPos(imp: number): string {
  return `${clamp(100 - imp, 18, 76)}%`
}

function sourceTone(id: string): string {
  if (id.startsWith('O') || id.startsWith('KR')) {
    return 'anchor'
  }
  if (id.startsWith('S')) {
    return 'scenario'
  }
  if (id.startsWith('P')) {
    return 'problem'
  }
  if (id.startsWith('Q')) {
    return 'question'
  }
  if (id.startsWith('C')) {
    return 'constraint'
  }
  return 'requirement'
}

function normalizeDemandDrafts(rows: Record<string, unknown>[]): DemandDecision[] {
  const base = [
    {
      id: 'R1',
      title: '取消归因细分',
      state: 'ready' as const,
      priority: 'P0',
      imp: 88,
      urg: 86,
      conclusion: '商家拒单不属于用户主动取消',
      demand: '原因枚举与统计口径拆分',
      sources: ['O1', 'S2', 'P2', 'C1', 'Q4'],
    },
    {
      id: 'R2',
      title: '取消确认成本提示',
      state: 'blocked' as const,
      priority: 'P1 / 待 Q1',
      imp: 82,
      urg: 56,
      conclusion: '成本提示成立，但展示密度未定',
      demand: '取消前展示成本与可免责状态',
      sources: ['KR2', 'S1', 'S4', 'P1', 'Q1', 'C5', 'C2'],
    },
    {
      id: 'R3',
      title: '下单前确认与缓冲',
      state: 'later' as const,
      priority: 'P2',
      imp: 58,
      urg: 42,
      conclusion: '犹豫型取消先不扩大惩罚',
      demand: '多人/用券场景确认或短时缓冲',
      sources: ['KR3', 'S3', 'S4', 'P3', 'Q3', 'C2'],
    },
  ]
  const byId = new Map(rows.map((row) => [String(row.id), row]))
  return base.map((item) => {
    const row = byId.get(item.id)
    const saved = positions[item.id]
    return {
      ...item,
      title: readString(row?.name) ?? item.title,
      demand: readString(row?.one_liner) ?? item.demand,
      imp: saved?.imp ?? item.imp,
      urg: saved?.urg ?? item.urg,
    }
  })
}

function parsePosition(raw: string): { imp: number; urg: number } {
  try {
    const parsed = JSON.parse(raw) as { imp?: unknown; urg?: unknown }
    return {
      imp: typeof parsed.imp === 'number' ? parsed.imp : 50,
      urg: typeof parsed.urg === 'number' ? parsed.urg : 50,
    }
  } catch {
    return { imp: 50, urg: 50 }
  }
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
</script>

<template>
  <div class="dc">
    <div class="dc-toolbar">
      <div class="left">
        <span class="kicker mono">REVIEW METHOD</span>
        <div class="axis-toggle wide">
          <button
            v-for="tab in METHOD_TABS"
            :key="tab.id"
            :class="{ on: activeMethod === tab.id }"
            @click="activeMethod = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>
      <div class="right">
        <span class="lane-chip scenario"><i />场景来源</span>
        <span class="lane-chip constraint"><i />共享约束</span>
        <span class="lane-chip question"><i />待证疑问</span>
        <span class="lane-chip requirement"><i />生成需求</span>
        <button class="btn btn-sm">
          <Icon
            name="sparkle"
            :size="11"
          />
          换一套象限
        </button>
        <button
          class="btn btn-sm primary"
          :disabled="locking"
          @click="lockContract"
        >
          <Icon
            name="check"
            :size="11"
            :stroke-width="2.25"
          />
          锁定合同
        </button>
      </div>
    </div>

    <div class="dc-plot dc-with-bundles">
      <div class="dc-matrix-wrap">
        <div class="dc-axis-tick t-high">
          ↑ 高重要
        </div>
        <div class="dc-axis-tick t-low">
          低重要
        </div>
        <div class="dc-axis-tick t-yes">
          → 紧急
        </div>
        <div class="dc-axis-tick t-no">
          可后置
        </div>
        <div class="dc-axis dc-axis-y">
          IMPORTANCE · 重要性
        </div>
        <div class="dc-axis dc-axis-x">
          URGENCY · 紧急性
        </div>

        <div
          ref="matrixFrame"
          class="dc-plot-frame"
        >
          <div class="dc-quad tl">
            <strong>SCHEDULE</strong>
            重要 · 可后置
            <small>排期但不抢 P0</small>
          </div>
          <div class="dc-quad tr">
            <strong>FORM DEMAND</strong>
            重要 · 紧急
            <small>进入需求草案</small>
          </div>
          <div class="dc-quad bl">
            <strong>PARK</strong>
            低重要 · 可后置
            <small>保留证据即可</small>
          </div>
          <div class="dc-quad br">
            <strong>SMALL FIX</strong>
            低重要 · 紧急
            <small>作为补充规则</small>
          </div>

          <div
            v-for="item in demands"
            :key="item.id"
            class="dc-demand-card"
            :class="item.state"
            :style="{ left: cardXPos(item.urg), top: cardYPos(item.imp) }"
            @pointerdown="startDrag($event, item)"
          >
            <div class="dc-demand-head">
              <span>{{ item.id }}</span>
              <b>{{ item.priority }}</b>
            </div>
            <h4>{{ item.title }}</h4>
            <p>{{ item.conclusion }}</p>
            <div class="dc-source-row">
              <span
                v-for="source in item.sources.slice(0, 5)"
                :key="`${item.id}-${source}`"
                class="dc-src-pill"
                :class="sourceTone(source)"
              >
                {{ source }}
              </span>
              <span
                v-if="item.sources.length > 5"
                class="dc-src-more"
              >
                +{{ item.sources.length - 5 }}
              </span>
            </div>
          </div>

          <button
            class="dc-add-demand"
            style="left: 70%; top: 48%"
            @click="addCandidate"
          >
            <Icon
              name="plus"
              :size="10"
            />
            补一个需求候选
          </button>

          <div class="dc-method-note">
            <div class="tag">
              当前标签方法
            </div>
            <p><strong>需求标签</strong> 只复核 02 的输出；场景、疑问、约束仍作为来源挂在需求下，而不是在这里重新分析。</p>
          </div>
        </div>
      </div>

      <div class="dc-bundle-panel">
        <div class="dc-bundle-panel-head">
          <div>
            <div class="tag">
              DEMAND BUNDLES
            </div>
            <h4>复核生成需求</h4>
          </div>
          <button
            class="btn btn-sm primary"
            @click="addCandidate"
          >
            <Icon
              name="plus"
              :size="10"
            />
            补需求
          </button>
        </div>

        <div class="dc-bundle-list">
          <div
            v-for="item in demands"
            :key="`bundle-${item.id}`"
            class="dc-bundle"
            :class="item.state"
          >
            <div class="dc-bundle-top">
              <span class="dc-bundle-id">{{ item.id }}</span>
              <span class="dc-bundle-priority">{{ item.priority }}</span>
            </div>
            <h5>{{ item.title }}</h5>
            <p>{{ item.demand }}</p>
            <div class="dc-bundle-sources">
              <span
                v-for="source in item.sources"
                :key="`${item.id}-bundle-${source}`"
                class="dc-src-pill"
                :class="sourceTone(source)"
              >
                {{ source }}
              </span>
              <button class="dc-add-source">
                <Icon
                  name="plus"
                  :size="9"
                />
                来源
              </button>
            </div>
          </div>
        </div>

        <div class="dc-shared-box">
          <div class="tag">
            SHARED SOURCES
          </div>
          <div
            v-for="item in SHARED_SOURCES"
            :key="item.id"
            class="dc-shared-row"
          >
            <span
              class="dc-src-pill"
              :class="sourceTone(item.id)"
            >
              {{ item.id }}
            </span>
            <div>
              <strong>{{ item.title }}</strong>
              <span>影响 {{ item.binds.join(' / ') }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="dc-conflicts dc-outputs">
      <div class="dc-conflicts-head">
        <h4>
          <div class="ico">
            <Icon
              name="rule"
              :size="11"
            />
          </div>
          02 输出 → 交付合同
        </h4>
        <p>每条需求都显示来源链；评审只决定锁定、候选或退回 02 补证据。</p>
      </div>

      <div
        v-for="(item, index) in demands"
        :key="`out-${item.id}`"
        class="dc-output-card"
        :class="item.state"
      >
        <div class="head">
          <div class="tag">
            <Icon
              :name="item.state === 'ready' ? 'check' : item.state === 'blocked' ? 'warn' : 'question'"
              :size="10"
            />
            CONCLUSION #{{ index + 1 }}
          </div>
          <div class="kicker mono">
            FROM {{ item.sources.length }} SOURCES
          </div>
        </div>
        <h5>{{ item.conclusion }}</h5>
        <p>{{ item.sources.join(' / ') }} 共同支撑；若来源不足，退回 02 继续归纳。</p>
        <div class="output-line">
          <span>需求</span>{{ item.id }} · {{ item.demand }} · {{ item.priority }}
        </div>
      </div>
    </div>

    <div
      v-if="blocker"
      class="dc-blocker"
    >
      {{ blocker }}
    </div>
  </div>
</template>

<style scoped>
.dc-demand-card {
  cursor: grab;
  user-select: none;
}

.dc-demand-card:active {
  cursor: grabbing;
}

.dc-blocker {
  position: absolute;
  right: 24px;
  bottom: 18px;
  z-index: 8;
  max-width: 360px;
  padding: 10px 12px;
  border: 1px solid oklch(0.48 0.10 75 / 0.62);
  border-radius: var(--r-md);
  background: oklch(0.30 0.07 75 / 0.82);
  color: var(--ink-1);
  font-size: 12px;
}
</style>
