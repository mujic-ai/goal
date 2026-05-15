<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { BrainstormNodeRow } from '../../shared/types/brainstorm'
import Icon from '../components/icons/Icon.vue'
import { listData } from '../api/data'
import { useFrameStore } from '../stores/frame'
import { useProjectStore } from '../stores/project'

const frame = useFrameStore()
const projects = useProjectStore()
const router = useRouter()

const briefExpanded = ref(false)
const materialNodes = ref<BrainstormNodeRow[]>([])

const goalTitle = computed(() => frame.bigGoal?.title ?? '尚未标出大目标')
const goalBody = computed(
  () =>
    frame.bigGoal?.body ??
    '请先在 01 写下案由，并标出足够清晰的大目标。',
)
const briefText = computed(() => frame.brief)
const briefPreview = computed(() => {
  if (briefExpanded.value) {
    return briefText.value
  }
  const compact = briefText.value.replace(/\s+/g, ' ').trim()
  return compact.length > 64 ? `${compact.slice(0, 64)}……` : compact
})
const sceneItems = computed(() => {
  const items = materialNodes.value
    .filter((node) => node.kind === 'material' || node.col === 'material')
    .map((node) => node.title)
    .filter(Boolean)
    .slice(0, 4)
  return items
})
const boundaryItems = computed(() => {
  const items = frame.anchorsByKind.BOUNDARY.map((anchor) => anchor.title).slice(0, 4)
  return items
})
const unknownText = computed(
  () =>
    frame.unknown?.body ??
    frame.unknown?.title ??
    '暂无待分析疑问。请先补充案由材料。',
)
const summaryLabel = computed(
  () =>
    `${frame.anchorsByKind.BIG_GOAL.length} 个大目标 · ${sceneItems.value.length} 类材料 · ${boundaryItems.value.length} 条边界 · ${frame.unknownCount} 个疑问`,
)
const advanceTitle = computed(() =>
  frame.canAdvance ? '进入 02 归纳工作台' : '请先在 01 写满 50 字并标出 1 个大目标',
)

onMounted(async () => {
  window.addEventListener('keydown', handleKeydown)
  await projects.refresh()
  let project = projects.currentProject
  if (!project) {
    project = await projects.create({
      name: '未命名项目',
      goal: null,
    })
  }
  await frame.load(project.id)
  await loadMaterials(project.id)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    void back()
  }
}

async function loadMaterials(projectId: string): Promise<void> {
  const rows = (await listData({
    repo: 'nodes',
    filters: { project_id: projectId },
  })) as unknown as BrainstormNodeRow[]
  materialNodes.value = rows
    .filter((node) => node.deleted_at === null)
    .sort((left, right) => left.pos_y - right.pos_y)
}

async function back(): Promise<void> {
  await router.push('/frame')
}

async function advance(): Promise<void> {
  if (!frame.canAdvance) {
    return
  }
  await frame.advanceToBrainstorm()
  await router.push('/brainstorm')
}

async function copyCaseCard(): Promise<void> {
  const markdown = [
    `# ${goalTitle.value}`,
    '',
    `## BIG GOAL`,
    goalBody.value,
    '',
    `## SCENES`,
    ...sceneItems.value.map((item) => `- ${item}`),
    '',
    `## BOUNDARIES`,
    ...boundaryItems.value.map((item) => `- ${item}`),
    '',
    `## UNKNOWNS`,
    unknownText.value,
  ].join('\n')
  await navigator.clipboard?.writeText(markdown).catch(() => undefined)
}
</script>

<template>
  <div class="fr-focus">
    <div class="ff-topbar">
      <button
        class="ff-back"
        @click="back"
      >
        <Icon
          name="chevL"
          :size="13"
          :stroke-width="2"
        />
        <span>返回写作视图</span>
      </button>

      <div class="ff-brief">
        <span class="ff-brief-lbl">PROJECT BRIEF</span>
        <span
          class="ff-brief-text"
          :class="{ expanded: briefExpanded }"
        >
          {{ briefPreview }}
        </span>
        <button
          class="ff-brief-toggle"
          @click="briefExpanded = !briefExpanded"
        >
          {{ briefExpanded ? '▴ 收起 brief' : '▾ 展开 brief' }}
        </button>
      </div>

      <div class="ff-topbar-right">
        <span class="ff-mode-pill"><i />立案复核</span>
        <button class="btn ghost btn-sm">
          <Icon
            name="sparkle"
            :size="11"
          />
          AI 提示 · 2
        </button>
        <button
          class="btn btn-sm"
          @click="copyCaseCard"
        >
          <Icon
            name="download"
            :size="11"
          />
          导出案由卡
        </button>
      </div>
    </div>

    <div class="ff-tree-canvas">
      <div class="ff-tree-head">
        <h3>Case file</h3>
        <small>01b 只复核大目标、对象、边界和待分析点；OKR 树会在 02b 从工作台自动生成。</small>
      </div>

      <div class="case-board">
        <section class="case-card primary">
          <div class="case-kicker">
            BIG GOAL
          </div>
          <h4>{{ goalTitle }}</h4>
          <p>{{ goalBody }}</p>
          <div class="case-tags">
            <span>目标方向</span>
            <span>待取证</span>
          </div>
        </section>

        <section class="case-card">
          <div class="case-kicker">
            SCENES
          </div>
          <h4>先进入 02 的材料</h4>
          <ul>
            <li
              v-for="item in sceneItems"
              :key="item"
            >
              {{ item }}
            </li>
          </ul>
        </section>

        <section class="case-card">
          <div class="case-kicker">
            BOUNDARIES
          </div>
          <h4>不能提前变成 NG</h4>
          <ul>
            <li
              v-for="item in boundaryItems"
              :key="item"
            >
              {{ item }}
            </li>
          </ul>
        </section>

        <section class="case-card warning">
          <div class="case-kicker">
            UNKNOWNS
          </div>
          <h4>进入 02 后归纳</h4>
          <p>{{ unknownText }}</p>
          <div class="case-route">
            <span>01b</span>
            <Icon
              name="arrow"
              :size="13"
            />
            <span>02 归纳工作台</span>
            <Icon
              name="arrow"
              :size="13"
            />
            <span>02b 生成结果</span>
          </div>
        </section>
      </div>
    </div>

    <div class="ff-foot">
      <div class="left">
        <span class="pill iris"><span class="dot" />{{ summaryLabel }}</span>
        <span class="hint">01b 是复核页，不是拆解页。<strong>Esc</strong> 或左上「返回」回到写作视图。</span>
      </div>
      <button
        class="btn primary"
        :disabled="!frame.canAdvance"
        :title="advanceTitle"
        @click="advance"
      >
        进入 02 归纳工作台
        <Icon
          name="arrow"
          :size="13"
          :stroke-width="2.25"
        />
      </button>
    </div>
  </div>
</template>

<style scoped>
.ff-brief-text.expanded {
  white-space: normal;
}

.ff-foot .btn:disabled {
  cursor: default;
  opacity: 0.45;
}
</style>
