<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { pingHealth } from './api/health'
import { STAGE_NAV_ITEMS } from '../shared/stages'
import type { StageId } from '../shared/types/stage'
import { Sidebar, Topbar, type TopbarAction } from './components/shell'
import { useAutoSave } from './composables/useAutoSave'
import { useShellStore } from './stores/shell'

const healthStatus = ref('checking IPC...')
const shell = useShellStore()
const route = useRoute()
const { autoSavedLabel } = useAutoSave()

const topbar = computed(() => TOPBAR_BY_ROUTE[String(route.name)] ?? TOPBAR_BY_ROUTE.overview)
const projectName = computed(() => 'Reservation v2 — late-cancel policy')

watch(
  () => route.path,
  (path) => {
    const item = STAGE_NAV_ITEMS.find((stage) => stage.path === path)
    if (item) {
      shell.setCurrentStage(item.id as StageId)
    }
  },
  { immediate: true },
)

onMounted(async () => {
  try {
    const health = await pingHealth()
    healthStatus.value = `IPC ${health.ok ? 'ok' : 'failed'} · ${health.databasePath}`
  } catch (error) {
    healthStatus.value = error instanceof Error ? error.message : 'IPC health check failed'
  }
})

const TOPBAR_BY_ROUTE: Record<
  string,
  { kicker: string; title: string; sub: string; actions: TopbarAction[] }
> = {
  overview: {
    kicker: 'OVERVIEW · CONSTELLATION',
    title: '全景图',
    sub: '所有阶段一眼可见 — 当前在哪、什么阻塞、终点是什么。',
    actions: [
      { label: '时间机器', icon: 'history', variant: 'ghost' },
      { label: '分享', icon: 'share' },
      { label: '复制下一轮 Prompt', icon: 'zap', variant: 'primary' },
    ],
  },
  frame: {
    kicker: 'STAGE 01 · FRAME',
    title: '立目标',
    sub: '一段话说清你要做什么 — 这里只立案由、对象、初始边界，不提前拆小目标。',
    actions: [
      { label: '历史草稿', icon: 'history', variant: 'ghost' },
      { label: '导入 PRD', icon: 'download' },
      { label: '锁定目标', icon: 'check', variant: 'primary' },
    ],
  },
  'frame-focus': {
    kicker: 'STAGE 01B · CASE FILE',
    title: '立案复核',
    sub: '从写作视图进入：复核大目标、场景材料、边界与未知点；OKR 树不在这里手填。',
    actions: [
      { label: '历史草稿', icon: 'history', variant: 'ghost' },
      { label: '分享案由卡', icon: 'share' },
      { label: '进入 02', icon: 'check', variant: 'primary' },
    ],
  },
  brainstorm: {
    kicker: 'STAGE 02 · INFERENCE',
    title: '归纳工作台',
    sub: '从 01 的大目标出发，把材料、场景、卡点、约束归纳成目标、KR、NG 与需求草案。',
    actions: [
      { label: '仅看弱结论', icon: 'filter', variant: 'ghost' },
      { label: '建议聚类', icon: 'sparkle' },
      { label: '打开生成结果', icon: 'arrow', variant: 'primary' },
    ],
  },
  generated: {
    kicker: 'STAGE 02B · GENERATED OUTPUT',
    title: '生成结果',
    sub: '从归纳图谱生成 OKR / KR / NG / 需求草案，并在锁定前保持可回溯。',
    actions: [
      { label: '返回 02', icon: 'arrow', variant: 'ghost' },
      { label: '重新生成', icon: 'sparkle' },
      { label: '锁定输出', icon: 'check', variant: 'primary' },
    ],
  },
  'requirement-detail': {
    kicker: 'STAGE 02C · REQUIREMENT DETAIL',
    title: '需求详情',
    sub: '把 02b 的需求草案补成可交付 PRD，并保留来源链。',
    actions: [
      { label: '返回结果', icon: 'arrow', variant: 'ghost' },
      { label: '补验收', icon: 'sparkle' },
      { label: '进入 03', icon: 'check', variant: 'primary' },
    ],
  },
  decide: {
    kicker: 'STAGE 03 · REVIEW',
    title: '评审锁定',
    sub: '复核 02 输出，锁定真正要交付的需求合同。',
    actions: [
      { label: '切换方法', icon: 'filter', variant: 'ghost' },
      { label: '找共享来源', icon: 'sparkle' },
      { label: '锁定合同', icon: 'check', variant: 'primary' },
    ],
  },
  architect: {
    kicker: 'STAGE 04 · DESIGN',
    title: '画结构',
    sub: '把锁定需求落到结构节点、接口、规则与事件，并绑定需求合同。',
    actions: [
      { label: '自动布局', icon: 'sparkle', variant: 'ghost' },
      { label: '从合同再生成', icon: 'zap' },
      { label: '进入 05', icon: 'check', variant: 'primary' },
    ],
  },
  storyboard: {
    kicker: 'STAGE 05 · FLOW',
    title: '串动线',
    sub: '把结构与需求变成页面、状态、异常分支和可验收的用户路径。',
    actions: [
      { label: '仅看缺口', icon: 'filter', variant: 'ghost' },
      { label: '画选中页 UI', icon: 'sparkle' },
      { label: '进入 06', icon: 'check', variant: 'primary' },
    ],
  },
  ship: {
    kicker: 'STAGE 06 · HANDOFF',
    title: '交付',
    sub: '生成合同、图谱和验收清单；preflight 全部通过后才能导出。',
    actions: [
      { label: '重生成合同', icon: 'history', variant: 'ghost' },
      { label: '复制 Prompt', icon: 'share' },
      { label: '导出 ZIP', icon: 'download', variant: 'primary' },
    ],
  },
}
</script>

<template>
  <div class="app">
    <Sidebar
      :active-stage="shell.currentStage"
      :project="projectName"
      :auto-saved-at="autoSavedLabel"
    />

    <main class="main">
      <Topbar
        :kicker="topbar.kicker"
        :title="topbar.title"
        :sub="topbar.sub"
        :actions="topbar.actions"
      />
      <RouterView />
    </main>

    <aside class="copilot t08-copilot-placeholder">
      <div class="copilot-head">
        <div class="who">
          <div class="avatar" />
          <div>
            <h3>Atlas · Copilot</h3>
            <div class="meta">
              T09 WILL ATTACH STREAMING
            </div>
          </div>
        </div>
      </div>
      <div class="copilot-context">
        <div class="pulse" />
        <div class="ctx-text">
          {{ healthStatus }}
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.t08-copilot-placeholder {
  border-left: 1px solid var(--line-soft);
}
</style>
