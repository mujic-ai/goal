<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { STAGE_NAV_ITEMS } from '../shared/stages'
import type { StageId } from '../shared/types/stage'
import { Copilot } from './components/copilot'
import { Sidebar, Topbar, type TopbarAction } from './components/shell'
import { useAutoSave } from './composables/useAutoSave'
import { useProjectStore } from './stores/project'
import { useShellStore } from './stores/shell'

const shell = useShellStore()
const projects = useProjectStore()
const route = useRoute()
const { autoSavedLabel } = useAutoSave()

const topbar = computed(() => TOPBAR_BY_ROUTE[String(route.name)] ?? TOPBAR_BY_ROUTE.overview)
const projectName = computed(() => projects.currentProject?.name ?? '未命名项目')
const hideCopilot = computed(() => route.name === 'frame-focus')
const appGridTemplate = computed(() => {
  const left = shell.sidebarHidden ? '56px' : '256px'
  const right = hideCopilot.value ? '0' : shell.copilotHidden ? '56px' : '360px'
  return `${left} minmax(0, 1fr) ${right}`
})

watch(
  () => route.path,
  (path) => {
    if (path === '/frame/focus') {
      shell.setCurrentStage('frame')
      return
    }
    const item = STAGE_NAV_ITEMS.find((stage) => stage.path === path)
    if (item) {
      shell.setCurrentStage(item.id as StageId)
    }
  },
  { immediate: true },
)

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
  settings: {
    kicker: 'SETTINGS · LOCAL',
    title: '设置',
    sub: '配置 Codex CLI、Prompt 覆盖、存储、编辑与交付开关。',
    actions: [
      { label: '重置示例项目', icon: 'history', variant: 'ghost' },
      { label: '导出整个项目', icon: 'download' },
      { label: '保存设置', icon: 'check', variant: 'primary' },
    ],
  },
}
</script>

<template>
  <div
    class="app"
    :style="{ gridTemplateColumns: appGridTemplate }"
  >
    <Sidebar
      :active-stage="shell.currentStage"
      :collapsed="shell.sidebarHidden"
      :project="projectName"
      :auto-saved-at="autoSavedLabel"
      @toggle-collapse="shell.toggleSidebar"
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

    <Copilot
      v-if="!hideCopilot"
      :collapsed="shell.copilotHidden"
      :stage-id="shell.currentStage"
      @toggle-collapse="shell.toggleCopilot"
    />
  </div>
</template>
