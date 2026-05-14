<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Icon from '../components/icons/Icon.vue'
import { getData, listData } from '../api/data'
import { applyOps } from '../api/ops'
import { useCopilotStore } from '../stores/copilot'
import { useProjectStore } from '../stores/project'

type DraftForm = {
  id: string
  project_id: string
  source_node: string
  name: string
  priority: string
  one_liner: string
  background: string
  what_to_do: string
  boundary: string
  prd_score: number
  status: string
  version: number
}

type AcceptanceItem = {
  id: string
  draft_id: string
  req_id: null
  text: string
  checked: 0 | 1
  ord: number
}

type AttachmentItem = {
  id: string
  project_id: string
  draft_id: string
  filename: string
  type: string | null
  meta: string | null
  url: string | null
  rel_path: string | null
  state: string
  created_at: string
}

const route = useRoute()
const router = useRouter()
const projects = useProjectStore()
const copilot = useCopilotStore()
const draft = reactive<DraftForm>(defaultDraft(String(route.params.draftId ?? 'R1')))
const acceptance = ref<AcceptanceItem[]>([])
const attachments = ref<AttachmentItem[]>([])
const loading = ref(false)
const blocker = ref('')
const timers = new Map<string, number>()

const prdScore = computed(() => {
  const fields = [draft.name, draft.priority, draft.one_liner, draft.background, draft.what_to_do]
  const filled = fields.filter((value) => value.trim().length > 0).length
  return Math.round((filled / fields.length) * 72)
})

onMounted(async () => {
  await projects.refresh()
  await loadDraft()
  copilot.setStageContext(`**${draft.id} · ${draft.name || '取消归因细分'}** · 正在写 PRD`, [
    '补验收',
    '生成 PRD',
    '关联附件',
  ])
  copilot.addAiMessage({
    id: `requirement-${draft.id}-seed`,
    stage: 'brainstorm',
    body: '这一屏承接 02b：左侧保留来源链，中间写 PRD，右侧放附件与验收口径。',
    suggestions: [
      {
        id: `requirement-${draft.id}-q4`,
        title: '还缺一个字段确认',
        tag: 'Q4',
        body: '如果商家拒单由客服代操作，actor 应算 merchant 还是 support？这会影响 is_user_responsible 的判定。',
        acceptLabel: '加到待确认',
        ignoreLabel: '忽略',
      },
    ],
  })
})

onBeforeUnmount(() => {
  for (const timer of timers.values()) {
    window.clearTimeout(timer)
  }
})

async function loadDraft(): Promise<void> {
  loading.value = true
  try {
    const draftId = String(route.params.draftId ?? 'R1')
    const row = await getData({ repo: 'requirement_drafts', key: draftId })
    Object.assign(draft, normalizeDraft(row, draftId))
    if (!row && projects.currentProjectId) {
      await applyOps({
        projectId: projects.currentProjectId,
        writeOps: [
          {
            kind: 'requirement_draft.upsert',
            table: 'requirement_drafts',
            data: {
              id: draft.id,
              project_id: projects.currentProjectId,
              source_node: draft.source_node,
              name: draft.name,
              priority: draft.priority,
              one_liner: draft.one_liner,
              background: draft.background,
              what_to_do: draft.what_to_do,
              boundary: draft.boundary,
              prd_score: draft.prd_score,
              status: draft.status,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              version: draft.version,
            },
          },
        ],
      })
    }
    await ensureSideData()
    await loadSideData()
  } finally {
    loading.value = false
  }
}

async function ensureSideData(): Promise<void> {
  if (!projects.currentProjectId) {
    return
  }
  const now = new Date().toISOString()
  const existingAcceptance = await listData({
    repo: 'acceptance_items',
    filters: { draft_id: draft.id },
  })
  const existingAttachments = await listData({
    repo: 'attachments',
    filters: { draft_id: draft.id },
  })
  const writeOps = []
  if (existingAcceptance.length === 0) {
    writeOps.push(
      ...DEFAULT_ACCEPTANCE.map((text, index) => ({
        kind: 'acceptance_item.upsert',
        table: 'acceptance_items',
        data: {
          id: `AC_${draft.id}_${index + 1}`,
          draft_id: draft.id,
          req_id: null,
          text,
          checked: index < 2 ? 1 : 0,
          ord: index,
        },
      })),
    )
  }
  if (existingAttachments.length === 0) {
    writeOps.push(
      ...DEFAULT_ATTACHMENTS.map((file, index) => ({
        kind: 'attachment.upsert',
        table: 'attachments',
        data: {
          id: `AT_${draft.id}_${index + 1}`,
          project_id: projects.currentProjectId,
          draft_id: draft.id,
          filename: file.name,
          type: file.type,
          meta: file.meta,
          url: null,
          rel_path: null,
          state: file.state,
          created_at: now,
        },
      })),
    )
  }
  if (writeOps.length > 0) {
    await applyOps({ projectId: projects.currentProjectId, writeOps })
  }
}

async function loadSideData(): Promise<void> {
  acceptance.value = (await listData({
    repo: 'acceptance_items',
    filters: { draft_id: draft.id },
  })) as unknown as AcceptanceItem[]
  attachments.value = (await listData({
    repo: 'attachments',
    filters: { draft_id: draft.id },
  })) as unknown as AttachmentItem[]
}

function scheduleSave(field: keyof DraftForm): void {
  const previous = timers.get(field)
  if (previous) {
    window.clearTimeout(previous)
  }
  timers.set(
    field,
    window.setTimeout(() => {
      void saveDraftField(field)
      timers.delete(field)
    }, 1000),
  )
}

async function saveDraftField(field: keyof DraftForm): Promise<void> {
  if (!projects.currentProjectId) {
    return
  }
  const now = new Date().toISOString()
  await applyOps({
    projectId: projects.currentProjectId,
    writeOps: [
      {
        kind: 'requirement_draft.update',
        table: 'requirement_drafts',
        key: draft.id,
        patch: {
          [field]: draft[field],
          prd_score: prdScore.value,
          updated_at: now,
        },
      },
    ],
  })
  draft.prd_score = prdScore.value
}

async function toggleAcceptance(item: AcceptanceItem, checked: boolean): Promise<void> {
  item.checked = checked ? 1 : 0
  await applyOps({
    projectId: projects.currentProjectId ?? undefined,
    writeOps: [
      {
        kind: 'acceptance_item.update',
        table: 'acceptance_items',
        key: item.id,
        patch: { checked: item.checked },
      },
    ],
  })
}

async function addAttachment(): Promise<void> {
  if (!projects.currentProjectId) {
    return
  }
  const now = new Date().toISOString()
  await applyOps({
    projectId: projects.currentProjectId,
    writeOps: [
      {
        kind: 'attachment.upsert',
        table: 'attachments',
        data: {
          id: `AT_${draft.id}_${Date.now()}`,
          project_id: projects.currentProjectId,
          draft_id: draft.id,
          filename: '补充材料链接',
          type: '外链',
          meta: '待填写',
          url: null,
          rel_path: null,
          state: '待确认',
          created_at: now,
        },
      },
    ],
  })
  await loadSideData()
}

async function sendToReview(): Promise<void> {
  blocker.value = ''
  if (!draft.name || !draft.one_liner || !draft.background || !draft.what_to_do) {
    blocker.value = '请先补齐需求名称、一句话描述、背景与具体做法。'
    return
  }
  if (acceptance.value.length === 0) {
    blocker.value = '请至少保留 1 条验收项。'
    return
  }
  if (!projects.currentProjectId) {
    blocker.value = '项目尚未加载完成。'
    return
  }
  await applyOps({
    projectId: projects.currentProjectId,
    writeOps: [
      {
        kind: 'requirement_draft.update',
        table: 'requirement_drafts',
        key: draft.id,
        patch: {
          status: 'review-ready',
          prd_score: prdScore.value,
          updated_at: new Date().toISOString(),
        },
      },
    ],
  })
  await router.push('/decide')
}

function normalizeDraft(row: Record<string, unknown> | null, id: string): DraftForm {
  return {
    id,
    project_id: readString(row?.project_id) ?? projects.currentProjectId ?? '',
    source_node: readString(row?.source_node) ?? `N_${projects.currentProjectId}_R1`,
    name: readString(row?.name) ?? '取消归因细分与统计口径拆分',
    priority: readString(row?.priority) ?? 'P0',
    one_liner:
      readString(row?.one_liner) ??
      '为了避免商家拒单污染用户主动取消率，系统需要在取消链路中记录 actor 与 reason，并把商家原因从用户惩罚与核心指标中剥离。',
    background:
      readString(row?.background) ??
      '当前取消事件只沉淀为统一 cancellation，商家拒单、系统超时、用户主动取消被混在同一个统计口径里。运营在复盘 24h 取消率时无法判断是真实用户行为变化，还是履约侧拒单带来的假波动。',
    what_to_do:
      readString(row?.what_to_do) ??
      '1. 取消事件新增 actor、reason、is_user_responsible 字段。\n2. 取消流程根据触发方自动落入用户主动取消、商家拒单、系统超时三类。\n3. 指标面板默认看新口径，并保留旧口径对照。\n4. 用户惩罚判断只读取 is_user_responsible=true 的事件。',
    boundary:
      readString(row?.boundary) ??
      '本需求不处理取消费用展示、不新增商家申诉流程、不改变现有订单关闭时序。未备餐前不得收费仍由 D2 的约束链路继续挂载。',
    prd_score: readNumber(row?.prd_score) ?? 72,
    status: readString(row?.status) ?? 'ready',
    version: readNumber(row?.version) ?? 1,
  }
}

function defaultDraft(id: string): DraftForm {
  return normalizeDraft(null, id)
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null
}

const SOURCE_GROUPS = [
  {
    title: '目标来源',
    items: [
      {
        id: 'O1',
        kind: 'anchor',
        title: '降低 24h 内取消订单占比',
        body: '本轮目标关注用户主动取消，不把商家履约失败混入同一口径。',
      },
    ],
  },
  {
    title: '场景与问题',
    items: [
      {
        id: 'S2',
        kind: 'scenario',
        title: '商家拒单',
        body: '商家拒单触发取消，却被算进用户取消率，导致复盘失真。',
      },
      {
        id: 'P2',
        kind: 'problem',
        title: '指标口径被污染',
        body: '惩罚用户会误伤；运营看不到真实主动取消改善。',
      },
    ],
  },
  {
    title: '疑问与约束',
    items: [
      {
        id: 'C1',
        kind: 'constraint',
        title: '未备餐前不得收费',
        body: '硬约束，未进入履约消耗前不能对用户做费用惩罚。',
      },
      {
        id: 'Q4',
        kind: 'question',
        title: '商家拒单是否绕过惩罚？',
        body: '需要明确 actor=merchant 时是否完全脱离用户取消规则。',
      },
    ],
  },
  {
    title: '已形成决策',
    items: [
      {
        id: 'D2',
        kind: 'decision',
        title: '先拆归因口径',
        body: '商家拒单 / 未备餐前取消先从用户主动取消里剥离，再决定是否进入惩罚策略。',
      },
    ],
  },
]

const DEFAULT_ATTACHMENTS = [
  { name: 'merchant-reject-samples.xlsx', type: '样本', meta: '327 条 · 近 14 天', state: '已关联' },
  { name: 'cancel_reason_mapping.csv', type: '口径', meta: '数据口径 v0.3', state: '待确认' },
  { name: '客服工单片段 · 5 条', type: '外链', meta: 'km.sankuai.com / comment', state: '已关联' },
]

const DEFAULT_ACCEPTANCE = [
  '取消原因枚举新增 merchant_reject / user_cancel / system_timeout 三类。',
  '商家拒单不进入用户主动取消率与用户惩罚判断。',
  '历史报表保留旧口径，同时展示新旧差异。',
  '接口返回 actor、reason、is_user_responsible 三个字段。',
]
</script>

<template>
  <div class="rd">
    <div class="rd-strip">
      <div class="rd-strip-left">
        <span class="kicker mono">OPENED FROM 02B · {{ draft.id }} OUTPUT</span>
        <span class="rd-status ready">
          <Icon
            name="check"
            :size="11"
            :stroke-width="2.25"
          />
          来源完整
        </span>
        <span class="rd-status">
          <Icon
            name="doc"
            :size="11"
          />
          PRD 草案
        </span>
        <span class="rd-status warn">
          <Icon
            name="warn"
            :size="11"
          />
          1 个疑问待确认
        </span>
      </div>
      <div class="rd-strip-right">
        <button class="btn btn-sm ghost">
          <Icon
            name="history"
            :size="11"
          />
          版本 {{ draft.version }}
        </button>
        <button class="btn btn-sm">
          <Icon
            name="link"
            :size="11"
          />
          复制引用
        </button>
        <button
          class="btn btn-sm primary"
          @click="sendToReview"
        >
          <Icon
            name="arrow"
            :size="11"
          />
          送入 03 评审
        </button>
      </div>
    </div>

    <div class="rd-layout">
      <aside class="rd-left">
        <div class="rd-panel-head">
          <div>
            <div class="tag">
              TRACE
            </div>
            <h4>来源信息</h4>
          </div>
          <span class="mono">5 + D2</span>
        </div>

        <div class="rd-source-list">
          <section
            v-for="group in SOURCE_GROUPS"
            :key="group.title"
            class="rd-source-group"
          >
            <div class="rd-group-title">
              {{ group.title }}
            </div>
            <div
              v-for="item in group.items"
              :key="item.id"
              class="rd-source-card"
              :class="item.kind"
            >
              <div class="rd-source-top">
                <span>{{ item.id }}</span>
                <b>{{ item.kind }}</b>
              </div>
              <h5>{{ item.title }}</h5>
              <p>{{ item.body }}</p>
            </div>
          </section>
        </div>
      </aside>

      <main class="rd-editor">
        <div class="rd-editor-head">
          <div>
            <div class="tag">
              REQUIREMENT DETAIL
            </div>
            <h3>{{ draft.id }} · 取消归因细分</h3>
            <p>由 D2 决策生成。这里不是只看线索，而是把需求写成可评审、可交付、可追踪的 PRD 草案。</p>
          </div>
          <div class="rd-score">
            <span>PRD</span>
            <strong>{{ prdScore }}%</strong>
            <small>{{ prdScore >= 60 ? '可进入评审' : '继续补全' }}</small>
          </div>
        </div>

        <div class="rd-title-row">
          <label>
            <span>需求名称</span>
            <input
              v-model="draft.name"
              @blur="scheduleSave('name')"
            />
          </label>
          <label>
            <span>优先级</span>
            <select
              v-model="draft.priority"
              @blur="scheduleSave('priority')"
            >
              <option>P0</option>
              <option>P1</option>
              <option>P2</option>
            </select>
          </label>
        </div>

        <label class="rd-field">
          <span>一句话描述</span>
          <textarea
            v-model="draft.one_liner"
            rows="3"
            @blur="scheduleSave('one_liner')"
          />
        </label>

        <div class="rd-editor-grid">
          <label class="rd-field">
            <span>背景与问题</span>
            <textarea
              v-model="draft.background"
              rows="6"
              @blur="scheduleSave('background')"
            />
          </label>
          <label class="rd-field">
            <span>具体要做什么</span>
            <textarea
              v-model="draft.what_to_do"
              rows="6"
              @blur="scheduleSave('what_to_do')"
            />
          </label>
        </div>

        <label class="rd-field">
          <span>边界与非目标</span>
          <textarea
            v-model="draft.boundary"
            rows="4"
            @blur="scheduleSave('boundary')"
          />
        </label>

        <div class="rd-prd-preview">
          <div>
            <span class="tag">PRD OUTLINE</span>
            <strong>背景 / 目标 / 规则 / 数据 / 验收</strong>
          </div>
          <button class="btn btn-sm">
            <Icon
              name="page"
              :size="11"
            />
            生成评审版
          </button>
        </div>
      </main>

      <aside class="rd-right">
        <section class="rd-side-card decision">
          <div class="rd-card-title">
            <Icon
              name="decision"
              :size="12"
            />
            决策摘要
          </div>
          <h5>D2 · 先拆归因口径</h5>
          <p>先解决“是不是用户责任”的判断，再决定惩罚与提示策略。需求只承接这个已收束结论。</p>
        </section>

        <section class="rd-side-card">
          <div class="rd-card-title">
            <Icon
              name="download"
              :size="12"
            />
            外部附件
          </div>
          <div class="rd-attachment-list">
            <div
              v-for="file in attachments"
              :key="file.id"
              class="rd-attachment"
            >
              <div class="rd-file-ico">
                <Icon
                  name="doc"
                  :size="12"
                />
              </div>
              <div>
                <strong>{{ file.filename }}</strong>
                <span>{{ file.type }} · {{ file.meta }}</span>
              </div>
              <em>{{ file.state }}</em>
            </div>
          </div>
          <button
            class="rd-attach-btn"
            @click="addAttachment"
          >
            <Icon
              name="plus"
              :size="11"
            />
            Attach 外部附件
          </button>
        </section>

        <section class="rd-side-card">
          <div class="rd-card-title">
            <Icon
              name="check"
              :size="12"
            />
            验收口径
          </div>
          <div class="rd-check-list">
            <label
              v-for="item in acceptance"
              :key="item.id"
              class="rd-check"
            >
              <input
                type="checkbox"
                :checked="item.checked === 1"
                @change="toggleAcceptance(item, ($event.target as HTMLInputElement).checked)"
              />
              <span>{{ item.text }}</span>
            </label>
          </div>
        </section>
      </aside>
    </div>
    <div
      v-if="blocker"
      class="rd-blocker"
    >
      {{ blocker }}
    </div>
  </div>
</template>

<style scoped>
.rd-blocker {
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
