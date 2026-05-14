<script setup lang="ts">
import { Mark } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { FrameHighlight } from '../../shared/types/frame'
import Icon from '../components/icons/Icon.vue'
import { useCopilotStore } from '../stores/copilot'
import { useFrameStore } from '../stores/frame'
import { useProjectStore } from '../stores/project'

const frame = useFrameStore()
const projects = useProjectStore()
const copilot = useCopilotStore()
const router = useRouter()
const ready = ref(false)

let saveTimer: number | null = null
let extractTimer: number | null = null

const editor = useEditor({
  extensions: [StarterKit, frameMark('pick'), frameMark('keep')],
  content: '',
  editorProps: {
    attributes: {
      'aria-label': 'PROJECT BRIEF · 自由书写',
    },
  },
  onUpdate: ({ editor: nextEditor }) => {
    frame.setBrief(nextEditor.getText({ blockSeparator: '\n\n' }))
  },
})

const primaryGoal = computed(() => frame.bigGoal?.title ?? '降低 24h 内取消订单占比')
const boundaryTitle = computed(
  () => frame.boundary?.title ?? '周末晚高峰、真实有事用户、商家拒单、三周灰度',
)
const unknownTitle = computed(
  () => frame.unknown?.title ?? '取消率口径、惩罚口径、VIP 权益影响仍待分析',
)
const footTitle = computed(() =>
  frame.canAdvance ? '进入 02 归纳工作台' : '请至少写满 50 字并标出 1 个大目标',
)

watch(
  () => frame.brief,
  () => {
    if (!ready.value) {
      return
    }
    scheduleFrameWork()
  },
)

watch(
  () => frame.highlights,
  () => {
    syncEditorContent()
  },
  { deep: true },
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
  await frame.load(project.id)
  syncEditorContent()
  ready.value = true
})

onBeforeUnmount(() => {
  clearTimers()
  editor.value?.destroy()
})

function scheduleFrameWork(): void {
  if (saveTimer) {
    window.clearTimeout(saveTimer)
  }
  if (extractTimer) {
    window.clearTimeout(extractTimer)
  }
  saveTimer = window.setTimeout(() => {
    void frame.save()
  }, 2000)
  extractTimer = window.setTimeout(() => {
    void frame.extract().then(() => syncEditorContent())
  }, 5000)
}

function clearTimers(): void {
  if (saveTimer) {
    window.clearTimeout(saveTimer)
  }
  if (extractTimer) {
    window.clearTimeout(extractTimer)
  }
}

function syncEditorContent(): void {
  const instance = editor.value
  if (!instance) {
    return
  }
  const currentText = instance.getText({ blockSeparator: '\n\n' })
  if (currentText === frame.brief && instance.isFocused) {
    return
  }
  instance.commands.setContent(toMarkedHtml(frame.brief, frame.highlights), { emitUpdate: false })
}

async function polishBrief(): Promise<void> {
  await copilot.ask({
    body: '请润色这段 brief，但不要新增事实。',
    template: 'frame/polish-brief',
    vars: { brief: frame.brief },
    stage: 'frame',
  })
}

async function advance(): Promise<void> {
  if (!frame.canAdvance) {
    return
  }
  await frame.advanceToBrainstorm()
  await router.push('/brainstorm')
}

function frameMark(name: 'pick' | 'keep') {
  return Mark.create({
    name,
    parseHTML() {
      return [{ tag: `span[data-frame-mark="${name}"]` }]
    },
    renderHTML() {
      return ['span', { class: name, 'data-frame-mark': name }, 0]
    },
  })
}

function toMarkedHtml(body: string, highlights: FrameHighlight[]): string {
  const ordered = [...highlights]
    .filter((highlight) => highlight.end > highlight.start)
    .sort((left, right) => left.start - right.start)
  let cursor = 0
  let html = ''
  for (const highlight of ordered) {
    if (highlight.start < cursor) {
      continue
    }
    html += escapeHtml(body.slice(cursor, highlight.start))
    html += `<span data-frame-mark="${highlight.type}" class="${highlight.type}">${escapeHtml(
      body.slice(highlight.start, highlight.end),
    )}</span>`
    cursor = highlight.end
  }
  html += escapeHtml(body.slice(cursor))
  return html
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>') || '<br>'}</p>`)
    .join('')
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;'
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '"':
        return '&quot;'
      case "'":
        return '&#039;'
      default:
        return char
    }
  })
}
</script>

<template>
  <div class="fr">
    <div class="fr-stage">
      <div class="fr-write">
        <div class="fr-prompt">
          01 · FRAME — START HERE
        </div>
        <h2 class="fr-q">
          你想解决什么？为什么这件事<em>值得分析</em>？
        </h2>
        <p class="fr-sub">
          这里先不拆小目标。用户只要把大目标、背景、对象、当前卡点和初始边界说清楚；后面的目标树会在 02 从材料里归纳出来。
        </p>

        <div class="fr-editor">
          <div class="lbl">
            PROJECT BRIEF · 自由书写
          </div>
          <EditorContent
            :editor="editor"
            class="body"
          />
          <span class="cursor" />
          <div class="fr-editor-foot">
            <div class="left">
              <span>{{ frame.wordCount }} 字 · {{ frame.savedLabel }}</span>
              <span class="live"><i />AI 正在听</span>
            </div>
            <div class="right">
              <button class="btn btn-sm ghost">
                <Icon
                  name="copy"
                  :size="11"
                />
                粘贴 PRD
              </button>
              <button
                class="btn btn-sm ghost"
                @click="polishBrief"
              >
                <Icon
                  name="sparkle"
                  :size="11"
                />
                让 AI 润色
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="fr-anchors">
        <div class="col-head">
          <h3>
            Case anchors <span class="badge">AI · LIVE</span>
          </h3>
          <div class="col-head-right">
            <small>{{ frame.clueLabel }}</small>
            <button
              class="btn btn-icon ghost"
              title="打开 01b — 复核案由与边界"
              @click="router.push('/frame/focus')"
            >
              <svg
                viewBox="0 0 24 24"
                width="12"
                height="12"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
            </button>
          </div>
        </div>

        <p class="fr-anchors-hint">
          写作视图只摘案由，不让用户在这里手工拆树。点 <strong>⤢</strong> 进 01b 复核后，再进入 02 归纳。
        </p>

        <div class="obj-stack">
          <div class="obj-card fresh">
            <div class="obj-card-head">
              <span class="obj-idx">G0</span>
              <span class="obj-kicker">
                <Icon
                  name="flag"
                  :size="10"
                />
                BIG GOAL
              </span>
              <button
                class="obj-card-expand"
                title="在 01b 复核"
                @click="router.push('/frame/focus')"
              >
                <Icon
                  name="arrow"
                  :size="11"
                  :stroke-width="2"
                />
              </button>
            </div>
            <h4>{{ primaryGoal }}</h4>
            <div class="obj-card-foot">
              <span class="obj-card-meta"><i class="d-o" />方向</span>
              <span class="obj-card-meta"><i class="d-kr" />待归纳</span>
            </div>
          </div>

          <div class="obj-card">
            <div class="obj-card-head">
              <span class="obj-idx">B1</span>
              <span class="obj-kicker">
                <Icon
                  name="scenario"
                  :size="10"
                />
                BOUNDARY
              </span>
            </div>
            <h4>{{ boundaryTitle }}</h4>
            <div class="obj-card-foot">
              <span class="obj-card-meta"><i class="d-ng" />{{ frame.boundaryCount }} 条边界线索</span>
            </div>
          </div>

          <div class="obj-card">
            <div class="obj-card-head">
              <span class="obj-idx">Q</span>
              <span class="obj-kicker">
                <Icon
                  name="question"
                  :size="10"
                />
                UNKNOWN
              </span>
            </div>
            <h4>{{ unknownTitle }}</h4>
            <div class="obj-card-foot">
              <span class="obj-card-meta"><i class="d-ng" />进入 02 聚类</span>
            </div>
          </div>

          <button
            class="obj-card add"
            @click="frame.extract"
          >
            <span class="ico">
              <Icon
                name="plus"
                :size="12"
                :stroke-width="2.5"
              />
            </span>
            <span>补一条线索</span>
          </button>
        </div>
      </div>
    </div>

    <div class="fr-foot">
      <div class="left">
        <span class="pill iris"><span class="dot" />{{ frame.countsLabel }}</span>
        <span class="hint"><strong>下一步：</strong>复核 01b 案由卡，或直接进入 <strong>02 · 归纳工作台</strong>。</span>
      </div>
      <button
        class="btn primary"
        :disabled="!frame.canAdvance"
        :title="footTitle"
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
.fr-editor {
  position: relative;
}

.fr-editor > .cursor {
  position: absolute;
  left: 20px;
  bottom: 62px;
  display: none;
}

.fr-editor :deep(.tiptap) {
  outline: none;
  min-height: 138px;
  white-space: pre-wrap;
}

.fr-editor :deep(.tiptap p) {
  margin: 0 0 12px;
}

.fr-editor :deep(.tiptap p:last-child) {
  margin-bottom: 0;
}

.fr-editor :deep(.pick) {
  background: oklch(0.30 0.08 268 / 0.5);
  border-bottom: 1px dashed var(--iris);
  border-radius: 3px;
  color: var(--iris-hi);
  padding: 0 2px;
}

.fr-editor :deep(.keep) {
  color: var(--ink-1);
}

.fr-anchors .col-head-right .btn-icon {
  width: 24px;
  height: 24px;
}

.fr-foot .btn:disabled {
  cursor: default;
  opacity: 0.45;
}
</style>
