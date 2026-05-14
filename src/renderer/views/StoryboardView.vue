<script setup lang="ts">
import '@vue-flow/core/dist/style.css'
import { VueFlow } from '@vue-flow/core'
import { computed, onMounted, watch, type Component } from 'vue'
import { useRouter } from 'vue-router'
import { applyOps } from '../api/ops'
import { checkPreflightStage } from '../api/preflight'
import Icon from '../components/icons/Icon.vue'
import { MINI_UI_COMPONENTS } from '../components/storyboard'
import { useCopilotStore } from '../stores/copilot'
import { useProjectStore } from '../stores/project'
import { useStoryboardStore, type PageNodeVm } from '../stores/storyboard'
import type { PageNodeKind } from '../../shared/types/storyboard'

const CATALOG = [
  {
    title: '卡片类型',
    meta: '拖到画布上组成页面动线',
    items: [
      { icon: 'page', name: '页面卡', desc: '真实页面、弹层、结果页', chip: 'P' },
      { icon: 'bolt', name: '动作卡', desc: '点击、输入、选择、返回', chip: 'A' },
      { icon: 'api', name: '请求卡', desc: '查询、提交、轮询、取消请求', chip: 'R' },
      { icon: 'diamond', name: '条件卡', desc: '权限、库存、锁单、VIP 分支', chip: 'C' },
      { icon: 'history', name: '状态卡', desc: 'loading、pending、error、success', chip: 'S' },
    ],
  },
  {
    title: '触发动作',
    meta: '连线上记录点击后发生什么',
    items: [
      { icon: 'bolt', name: 'tap / confirm', desc: '按钮触发后跳页或打开弹层', chip: 'UI' },
      { icon: 'api', name: 'request / resolve', desc: '发起请求并消费响应结果', chip: 'API' },
      { icon: 'diamond', name: 'if / else', desc: '按条件切换内容或页面', chip: 'IF' },
      { icon: 'history', name: 'retry / fallback', desc: '失败回落、重试、停留当前页', chip: 'FB' },
    ],
  },
  {
    title: 'AI 协作',
    meta: '基于选中页面继续讨论或画原型',
    items: [
      { icon: 'page', name: '选中页面上下文', desc: '聊天框出现 P2 badge', chip: 'CTX' },
      { icon: 'sparkle', name: '画选中页 UI', desc: '把页面卡扩成三态原型', chip: 'UI' },
      { icon: 'diamond', name: '补异常分支', desc: '发现缺失条件并生成节点', chip: 'AI' },
      { icon: 'link', name: '生成验收步骤', desc: '把 flow 转成可验证用例', chip: 'QA' },
    ],
  },
]

const graph = useStoryboardStore()
const projects = useProjectStore()
const copilot = useCopilotStore()
const router = useRouter()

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

watch(
  () => graph.selectedPage?.id,
  () => syncCopilotSelection(),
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
  syncCopilotSelection()
  seedCopilot()
})

function syncCopilotSelection(): void {
  const page = graph.selectedPage
  if (!page) {
    copilot.setSelection(null)
    copilot.setStageContext('当前上下文：**尚未选中页面**。', ['画选中页 UI', '补异常分支', '生成页面文案'])
    return
  }
  copilot.setSelection({ id: page.id, title: `${page.bid} · ${page.title} · ${page.req ?? 'NO REQ'}`, reqId: page.req ?? undefined })
  copilot.setStageContext(
    `当前上下文：**${page.bid} · ${page.title} · ${page.req ?? 'NO REQ'}**。AI 会同时带上 02 的来源链与 04 的接口约束。`,
    ['画选中页 UI', '补异常分支', '生成页面文案'],
  )
}

function seedCopilot(): void {
  const page = graph.selectedPage
  copilot.addAiMessage({
    id: 'storyboard-selected-page-seed',
    stage: 'storyboard',
    body: 'P2 不是孤立页面，它承接 REQ-1 的费用预览，也消费 04 的 cancel-preview 接口。需要拆成 loading preview、loaded with fee、blocked by merchant 三个可验收状态。',
    suggestions: [
      {
        id: 'storyboard-three-state-p2',
        title: '为选中页面生成 UI 原型',
        tag: page?.bid ?? 'P2',
        body: '我会把费用预览、免罚次数、商家锁单禁用态画成同一个弹层的三种状态，并把每个状态标回 REQ-1 / REQ-2。',
        acceptLabel: '画 P2 三态',
        ignoreLabel: '只补文案',
        writeOps:
          projects.currentProjectId && page
            ? [
                {
                  kind: 'page_node.update',
                  table: 'page_nodes',
                  key: page.id,
                  patch: {
                    mini_ui: page.miniKind || 'cancel-rule',
                    updated_at: new Date().toISOString(),
                  },
                },
              ]
            : [],
      },
      {
        id: 'storyboard-branch-gap',
        title: '条件分支缺口',
        tag: 'BRANCH',
        body: '当前主线已有成功与失败回落，还缺 REQ-2 的 VIP 免罚分支：user.tier = vip 时 P2 费用区应显示「本次免罚」。',
        acceptLabel: '加 VIP 分支',
        ignoreLabel: '先记待办',
      },
    ],
  })
}

async function selectNode(node: PageNodeVm): Promise<void> {
  await graph.selectPage(node.id)
  syncCopilotSelection()
  await copilot.ask({
    body: `基于 ${node.bid} 补全状态变化。`,
    template: 'storyboard/selected-page',
    vars: {
      selection: {
        id: node.bid,
        title: node.title,
        req: node.req,
        contract: node.contract,
      },
      userQuery: '补全状态变化',
    },
    stage: 'storyboard',
  })
}

async function addNode(kind: PageNodeKind): Promise<void> {
  await graph.createNode(kind)
}

async function addFlow(): Promise<void> {
  await graph.createNode('condition', 470, 330)
  await graph.createNode('branch', 620, 330)
}

async function generateAcceptance(): Promise<void> {
  if (!projects.currentProjectId) {
    return
  }
  await applyOps({
    projectId: projects.currentProjectId,
    writeOps: graph.requirements.map((req, index) => ({
      kind: 'acceptance_item.upsert',
      table: 'acceptance_items',
      data: {
        id: `AC_${projects.currentProjectId}_${req.id}_FLOW`,
        draft_id: null,
        req_id: req.id,
        text: `沿 ${req.binds} 验证 ${req.title}`,
        checked: 0,
        ord: index + 1,
      },
    })),
  })
  copilot.addAiMessage({
    id: `storyboard-acceptance-${Date.now()}`,
    stage: 'storyboard',
    body: '已把当前页面动线生成验收步骤草稿，稍后 06 会和 preflight 一起汇总。',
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
      id: `storyboard-preflight-${Date.now()}`,
      stage: 'storyboard',
      body: `进入 06 前校验未通过：${graph.validationError}`,
      suggestions: [
        {
          id: 'storyboard-preflight-blocker',
          title: '动线推进条件不足',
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
    stageId: 'storyboard',
  })
  if (report.status === 'blockers') {
    graph.setBlocker(formatStageBlockers(report.blockers))
    copilot.addAiMessage({
      id: `storyboard-preflight-${Date.now()}`,
      stage: 'storyboard',
      body: `进入 06 前校验未通过：${formatStageBlockers(report.blockers)}`,
      suggestions: [
        {
          id: 'storyboard-preflight-blocker',
          title: '动线推进条件不足',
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
        patch: { current_stage: 'handoff' },
      },
    ],
  })
  await router.push('/ship')
}

function formatStageBlockers(blockers: { message: string }[]): string {
  return blockers.map((item) => item.message).join('；') || 'Preflight 未通过。'
}

function miniComponent(kind: string): Component | null {
  return MINI_UI_COMPONENTS[kind as keyof typeof MINI_UI_COMPONENTS] ?? null
}
</script>

<template>
  <div class="sb">
    <div class="sb-bar">
      <div class="left">
        <span class="kicker mono">PAGE FLOW</span>
        <span class="sb-flow-pill active">
          <div class="ico">
            <Icon
              name="map"
              :size="11"
            />
          </div>
          晚高峰取消主线
        </span>
        <span class="sb-flow-pill">
          <div class="ico">
            <Icon
              name="diamond"
              :size="11"
            />
          </div>
          VIP 免罚分支
        </span>
      </div>
      <div class="right">
        <button
          class="btn btn-sm ghost"
          @click="addNode('page')"
        >
          <Icon
            name="plus"
            :size="11"
          />
          添加页面
        </button>
        <button
          class="btn btn-sm ghost"
          @click="addFlow"
        >
          <Icon
            name="link"
            :size="11"
          />
          添加动线
        </button>
        <button
          class="btn btn-sm"
          @click="addNode('condition')"
        >
          <Icon
            name="rule"
            :size="11"
          />
          条件分支
        </button>
      </div>
    </div>

    <div class="sb-workbench">
      <aside class="sb-builder">
        <div class="sb-panel-head">
          <div>
            <div class="kicker">
              USER EDITS
            </div>
            <h3>页面与动线</h3>
          </div>
          <button
            class="btn btn-icon ghost"
            @click="addNode('page')"
          >
            <Icon
              name="plus"
              :size="13"
            />
          </button>
        </div>

        <div class="sb-page-list">
          <div
            v-for="page in graph.builderPages"
            :key="page.id"
            class="sb-page-item"
            :class="{ selected: graph.selectedPage?.id === page.id }"
            @click="selectNode(page)"
          >
            <div class="sb-page-id">
              {{ page.bid }}
            </div>
            <div class="sb-page-copy">
              <strong>{{ page.title }}</strong>
              <span>{{ page.type }} · {{ page.displayMeta }} · {{ page.req }}</span>
            </div>
          </div>
        </div>

        <div class="sb-req-panel">
          <div class="kicker">
            REQUIREMENT ANCHORS
          </div>
          <div
            v-for="req in graph.requirements"
            :key="req.id"
            class="sb-req-card"
            :class="{ active: req.id === graph.selectedPage?.req }"
          >
            <div class="sb-req-top">
              <span>{{ req.id }}</span>
              <em>{{ req.from }}</em>
            </div>
            <strong>{{ req.title }}</strong>
            <p>{{ req.binds }}</p>
          </div>
        </div>

        <div class="sb-toolbox">
          <button @click="addNode('page')">
            <Icon
              name="page"
              :size="12"
            />
            新增页面
          </button>
          <button @click="addFlow">
            <Icon
              name="link"
              :size="12"
            />
            页面到页面
          </button>
          <button @click="addNode('condition')">
            <Icon
              name="diamond"
              :size="12"
            />
            条件分支
          </button>
          <button @click="addNode('request')">
            <Icon
              name="api"
              :size="12"
            />
            绑定请求
          </button>
        </div>

        <div class="sb-state-table">
          <div class="kicker">
            STATE LOG
          </div>
          <div
            v-for="row in graph.stateLog"
            :key="row.id"
            class="sb-state-line"
          >
            <span>{{ row.id }}</span>
            <strong>{{ row.title }}</strong>
            <em>{{ row.trail }}</em>
          </div>
        </div>
      </aside>

      <main class="sb-flow">
        <div class="sb-flow-head">
          <div>
            <div class="kicker">
              FLOW CANVAS
            </div>
            <h3>页面动线：取消订单</h3>
          </div>
          <div class="sb-flow-metrics">
            <span
              v-for="metric in graph.metrics"
              :key="metric"
            >
              {{ metric }}
            </span>
          </div>
        </div>

        <div class="sb-flow-canvas">
          <VueFlow
            class="sb-vue-flow-surface"
            :nodes="flowNodes"
            :edges="flowEdges"
            :nodes-draggable="false"
            :pan-on-drag="false"
            :zoom-on-scroll="false"
            :zoom-on-pinch="false"
            :zoom-on-double-click="false"
            :prevent-scrolling="false"
          />
          <svg
            class="sb-edge-layer"
            viewBox="0 0 1080 620"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="sbArrow"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0 0 L8 4 L0 8 Z" />
              </marker>
            </defs>
            <path
              v-for="edge in graph.edgeVms"
              :key="edge.id"
              class="sb-edge"
              :class="edge.lane"
              :d="edge.path_d ?? ''"
              marker-end="url(#sbArrow)"
            />
          </svg>

          <div
            v-for="edge in graph.edgeVms"
            :key="`${edge.id}-label`"
            class="sb-edge-label"
            :class="[edge.bid.toLowerCase(), edge.lane]"
          >
            <strong>{{ edge.label }}</strong>
            <span>{{ edge.result }}</span>
          </div>

          <div
            v-for="node in graph.nodeVms"
            :key="node.id"
            class="sb-node"
            :class="[node.kind, { selected: graph.selectedPage?.id === node.id }]"
            :style="{ left: `${node.pos_x}px`, top: `${node.pos_y}px` }"
            @click="selectNode(node)"
          >
            <div class="sb-node-top">
              <span class="sb-node-id">{{ node.bid }}</span>
              <span class="sb-node-kind">{{ node.kind }}</span>
            </div>
            <div class="sb-node-body">
              <div
                v-if="miniComponent(node.miniKind)"
                class="sb-node-mini"
              >
                <component :is="miniComponent(node.miniKind)" />
              </div>
              <div
                v-else
                class="sb-node-icon"
              >
                <Icon
                  :name="graph.iconForKind(node.kind)"
                  :size="16"
                />
              </div>
              <div class="sb-node-copy">
                <h4>{{ node.title }}</h4>
                <p>{{ node.caption }}</p>
              </div>
            </div>
            <div class="sb-node-state">
              <span class="sb-req-trace">{{ node.req }} · {{ node.contract }}</span>
              <strong>{{ node.displayMeta }}</strong>
            </div>
          </div>

          <div
            v-if="graph.blocker"
            class="sb-blocker"
          >
            <Icon
              name="warn"
              :size="12"
            />
            {{ graph.blocker }}
          </div>
        </div>

        <div
          class="sb-catalog"
          aria-label="Flow card and action catalog"
        >
          <section
            v-for="group in CATALOG"
            :key="group.title"
            class="sb-catalog-group"
          >
            <div class="sb-catalog-head">
              <h4>{{ group.title }}</h4>
              <span>{{ group.meta }}</span>
            </div>
            <div class="sb-catalog-list">
              <div
                v-for="item in group.items"
                :key="item.name"
                class="sb-catalog-item"
              >
                <div class="sb-catalog-icon">
                  <Icon
                    :name="item.icon"
                    :size="13"
                  />
                </div>
                <div class="sb-catalog-copy">
                  <strong>{{ item.name }}</strong>
                  <span>{{ item.desc }}</span>
                </div>
                <em>{{ item.chip }}</em>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>

    <div class="sb-foot">
      <div class="checks">
        <span
          v-for="check in graph.checks"
          :key="check.id"
          class="check"
          :class="check.state"
        >
          <Icon
            :name="check.state === 'ok' ? 'check' : 'warn'"
            :size="10"
            :stroke-width="check.state === 'ok' ? 2.25 : 1.75"
          />
          {{ check.text }}
        </span>
      </div>
      <div class="row gap-2">
        <button
          class="btn btn-sm"
          @click="generateAcceptance"
        >
          生成验收步骤
        </button>
        <button
          class="btn btn-sm primary"
          @click="advance"
        >
          <Icon
            name="arrow"
            :size="12"
          />
          进入 06
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sb-vue-flow-surface {
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
}

.sb-page-item,
.sb-node,
.sb-toolbox button {
  cursor: pointer;
}

.sb-blocker {
  position: absolute;
  right: 14px;
  top: 14px;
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
