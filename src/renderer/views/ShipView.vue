<script setup lang="ts">
/* eslint-disable vue/no-v-html */
import { onMounted } from 'vue'
import Icon from '../components/icons/Icon.vue'
import { useCopilotStore } from '../stores/copilot'
import { useProjectStore } from '../stores/project'
import { useShipStore } from '../stores/ship'

const projects = useProjectStore()
const ship = useShipStore()
const copilot = useCopilotStore()

onMounted(async () => {
  await projects.refresh()
  let project = projects.currentProject
  if (!project) {
    project = await projects.create({
      name: 'Reservation v2 — late-cancel policy',
      goal: '降低 24h 内取消订单占比',
    })
  }
  await ship.load(project.id)
  seedCopilot()
})

function seedCopilot(): void {
  copilot.setSelection(null)
  copilot.setStageContext('在 **交付** · 3 docs · 追溯校验已通过', [
    '↻ 重生成合同',
    '复制 Prompt',
    '⬇ 下载包',
  ])
  copilot.addAiMessage({
    id: 'ship-handoff-seed',
    stage: 'handoff',
    body: '合同已经从 02 的来源链、需求合同、结构对象和页面动线自动拼好。06 只展示交付结果；要改事实，请回到前面的阶段。',
    suggestions: [
      {
        id: 'ship-preflight-pass',
        title: '追溯校验通过',
        tag: 'PREFLIGHT',
        body: 'REQ 都有后端结构、前端动线和验收项；请求卡也已对齐 04 的接口签名。',
        acceptLabel: '导出合同',
        ignoreLabel: '查看矩阵',
      },
      {
        id: 'ship-next-prompt',
        title: '建议的下一轮 Prompt',
        tag: 'PROMPT',
        body: ship.promptBody,
        acceptLabel: '复制 Prompt',
      },
    ],
  })
}

async function copyActiveMarkdown(): Promise<void> {
  if (!ship.activeDoc) {
    return
  }
  await copyText(ship.activeDoc.content)
  notify(`已复制 ${ship.activeDoc.filename}`)
}

async function copyPrompt(): Promise<void> {
  await copyText(ship.promptBody)
  notify('已复制下一轮 Prompt')
}

function pushRepoPlaceholder(): void {
  notify('推到 Repo 将在打包交付阶段接入。')
}

async function downloadPackage(): Promise<void> {
  if (!ship.canExport) {
    notify('Preflight 尚未全部通过。')
    return
  }
  try {
    const result = await ship.exportZip()
    notify(`已导出 ${result.filename} · ${result.entries.length} files · ${result.path}`)
  } catch (error) {
    notify(error instanceof Error ? error.message : String(error))
  }
}

function scrollToSection(id: string): void {
  document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Clipboard can be unavailable in packaged smoke tests; the UI still reports the action.
  }
}

function notify(body: string): void {
  copilot.addAiMessage({
    id: `ship-note-${Date.now()}`,
    stage: 'handoff',
    body,
  })
}
</script>

<template>
  <div class="sh">
    <div class="sh-ready">
      <div
        v-for="card in ship.readyCards"
        :key="card.kind"
        class="sh-ready-card"
      >
        <div class="top">
          <div
            class="ico"
            :class="card.tone"
          >
            <Icon
              :name="card.icon"
              :size="11"
              :stroke-width="card.icon === 'check' ? 2.25 : 1.75"
            />
          </div>
          <h4>{{ card.filename }}</h4>
          <span class="badge ok">{{ card.status }}</span>
        </div>
        <div class="bar">
          <i style="width: 100%" />
        </div>
        <div class="sub">
          {{ card.sub }}
        </div>
      </div>
    </div>

    <div class="sh-bar">
      <div class="left">
        <span class="kicker mono">VIEWING</span>
        <button
          v-for="doc in ship.docs"
          :key="doc.kind"
          class="tab"
          :class="{ on: ship.activeKind === doc.kind }"
          @click="ship.setActive(doc.kind)"
        >
          <div class="icn">
            <Icon
              name="doc"
              :size="12"
            />
          </div>
          {{ doc.filename }}
        </button>
      </div>
      <div class="right">
        <button
          class="btn btn-sm ghost"
          @click="copyActiveMarkdown"
        >
          <Icon
            name="copy"
            :size="11"
          />
          复制 Markdown
        </button>
        <button
          class="btn btn-sm"
          @click="pushRepoPlaceholder"
        >
          <Icon
            name="github"
            :size="11"
          />
          推到 Repo
        </button>
        <button
          class="btn btn-sm primary"
          @click="copyPrompt"
        >
          <Icon
            name="zap"
            :size="11"
          />
          复制下一轮 Prompt
        </button>
      </div>
    </div>

    <div class="sh-body">
      <div class="sh-preview">
        <div class="file-tag">
          {{ ship.activeDoc?.filename }} · auto-built
        </div>
        <div v-html="ship.activeHtml" />
      </div>

      <div class="sh-outline">
        <div>
          <div class="ttl">
            OUTLINE · 7 章
          </div>
          <div class="sh-outline-list">
            <div
              v-for="item in ship.outline"
              :key="item.id"
              class="sh-out-item"
              :class="{ active: item.id === 'goal' }"
              @click="scrollToSection(item.id)"
            >
              <span class="no">{{ item.no }}</span>
              <span class="name">{{ item.name }}</span>
              <span class="badge">{{ item.badge }}</span>
            </div>
          </div>
        </div>

        <div>
          <div class="ttl">
            PREFLIGHT · 校验
          </div>
          <div class="sh-validation">
            <div
              v-for="item in ship.preflight"
              :key="item.id"
              class="sh-val-item"
              :class="{ bad: !item.passed }"
            >
              <Icon
                :name="item.passed ? 'check' : 'warn'"
                :size="13"
                :cls="item.passed ? 'check' : 'warn'"
                :stroke-width="item.passed ? 2.5 : 1.75"
              />
              <span>{{ item.label }}</span>
              <span class="jump">{{ item.passed_n }} / {{ item.total }}</span>
            </div>
          </div>
        </div>

        <div class="sh-export">
          <h4>把三个文件递给 AI</h4>
          <p>需求合同、结构对象、动线节点都已连到同一份实现合同，可以直接导出给下一轮 AI。</p>
          <div class="btn-row">
            <button
              class="btn btn-sm primary"
              :disabled="!ship.canExport || ship.exporting"
              @click="downloadPackage"
            >
              <Icon
                name="download"
                :size="11"
              />
              下载包
            </button>
            <button
              class="btn btn-sm"
              @click="copyPrompt"
            >
              <Icon
                name="copy"
                :size="11"
              />
              拷 Prompt
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sh-ready-card .ico.iris {
  background: oklch(0.3 0.08 268 / 0.5);
  color: var(--iris-hi);
}

.sh-ready-card .ico.green {
  background: oklch(0.28 0.06 160 / 0.5);
  color: var(--green);
}

.sh-bar .tab {
  white-space: nowrap;
}
</style>
