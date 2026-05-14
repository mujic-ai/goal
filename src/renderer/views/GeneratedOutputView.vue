<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { BrainstormGenerateOutputsOutput } from '../../shared/types/brainstorm'
import { OutputTreeNode } from '../components/brainstorm'
import Icon from '../components/icons/Icon.vue'
import { generateBrainstormOutputs } from '../api/brainstorm'
import { applyOps } from '../api/ops'
import { useCopilotStore } from '../stores/copilot'
import { useProjectStore } from '../stores/project'

const router = useRouter()
const projects = useProjectStore()
const copilot = useCopilotStore()
const output = ref<BrainstormGenerateOutputsOutput | null>(null)
const loading = ref(false)
const locking = ref(false)

const tree = computed(() => output.value?.tree ?? [])
const requirements = computed(() => output.value?.requirements ?? [])
const pack = computed(
  () =>
    output.value?.pack ?? {
      requirements: 0,
      kr: 0,
      ng: 0,
      pending: 0,
      roots: 0,
      objectives: 0,
    },
)
const treeMeta = computed(
  () => `${pack.value.roots} ROOT · ${pack.value.objectives} O · ${pack.value.kr} KR · ${pack.value.ng} NG`,
)

onMounted(async () => {
  await projects.refresh()
  if (!projects.currentProjectId) {
    return
  }
  loading.value = true
  try {
    output.value = await generateBrainstormOutputs({ projectId: projects.currentProjectId })
    copilot.setStageContext('**生成视图** · OKR / KR / NG / 需求', [])
    copilot.addAiMessage({
      id: 'generated-output-seed',
      stage: 'brainstorm',
      body: '这是派生视图，不是主流程。可以锁定输出，或回到 02 修改来源链。',
      suggestions: [
        {
          id: 'generated-r1-ready',
          title: '取消归因细分可直接写 PRD',
          tag: 'READY',
          body: 'R1 来源链完整：M2 / S2 / G1 / O1 / K1 / N1。建议进入 02C 继续写需求。',
          acceptLabel: '写需求',
          ignoreLabel: '稍后',
        },
      ],
    })
  } finally {
    loading.value = false
  }
})

async function lockOutputs(targetId?: string): Promise<void> {
  if (!projects.currentProjectId || requirements.value.length === 0) {
    return
  }
  locking.value = true
  const now = new Date().toISOString()
  const selected = targetId
    ? requirements.value.filter((requirement) => requirement.id === targetId)
    : requirements.value
  try {
    await applyOps({
      projectId: projects.currentProjectId,
      writeOps: selected.map((requirement) => ({
        kind: 'requirement_draft.upsert',
        table: 'requirement_drafts',
        data: {
          id: requirement.id,
          project_id: projects.currentProjectId,
          source_node: requirement.sourceNode,
          name: requirement.title,
          priority: requirement.state === 'ready' ? 'P1' : 'P2',
          one_liner: requirement.body,
          background: null,
          what_to_do: null,
          boundary: null,
          prd_score: requirement.state === 'ready' ? 72 : 48,
          status: requirement.state === 'ready' ? 'ready' : 'draft',
          created_at: now,
          updated_at: now,
          version: 1,
        },
      })),
    })
    await router.push(`/requirement/${selected[0]?.id ?? requirements.value[0]?.id}`)
  } finally {
    locking.value = false
  }
}

</script>

<template>
  <div class="go">
    <div class="go-strip">
      <div>
        <span class="kicker mono">GENERATED FROM 02</span>
        <h3>自动生成结果视图</h3>
        <p>这里只读 02 的关系链：目标树、KR、NG、需求全部带来源，不作为主流程手填入口。</p>
      </div>
      <div class="go-strip-actions">
        <button
          class="btn btn-sm ghost"
          @click="router.push('/brainstorm')"
        >
          <Icon
            name="link"
            :size="11"
          />
          回到画布
        </button>
        <button class="btn btn-sm">
          <Icon
            name="download"
            :size="11"
          />
          导出 OKR
        </button>
        <button
          class="btn btn-sm primary"
          :disabled="locking || loading"
          @click="lockOutputs()"
        >
          <Icon
            name="check"
            :size="11"
            :stroke-width="2.25"
          />
          锁定输出
        </button>
      </div>
    </div>

    <div class="go-layout">
      <main class="go-tree-panel">
        <div class="go-panel-head">
          <div>
            <div class="tag">
              OBJECTIVE TREE
            </div>
            <h4>O 树由归纳结果自动形成</h4>
          </div>
          <span class="mono">{{ treeMeta }}</span>
        </div>
        <div class="go-tree">
          <OutputTreeNode
            v-for="treeNode in tree"
            :key="treeNode.idx"
            :node="treeNode"
          />
        </div>
      </main>

      <aside class="go-output-panel">
        <section class="go-pack">
          <div class="tag">
            OUTPUT PACKAGE
          </div>
          <div class="go-pack-grid">
            <div><strong>{{ pack.requirements }}</strong><span>需求</span></div>
            <div><strong>{{ pack.kr }}</strong><span>KR</span></div>
            <div><strong>{{ pack.ng }}</strong><span>NG</span></div>
            <div><strong>{{ pack.pending }}</strong><span>待验证</span></div>
          </div>
        </section>

        <section class="go-req-list">
          <div class="go-section-head">
            <h4>需求草案</h4>
            <button
              class="btn btn-sm primary"
              @click="lockOutputs(requirements[0]?.id)"
            >
              <Icon
                name="page"
                :size="10"
              />
              生成 PRD
            </button>
          </div>
          <div
            v-for="item in requirements"
            :key="item.id"
            class="go-req"
            :class="item.state"
            @dblclick="lockOutputs(item.id)"
          >
            <div class="go-req-top">
              <span>{{ item.id }}</span>
              <b>{{ item.state }}</b>
            </div>
            <h5>{{ item.title }}</h5>
            <p>{{ item.body }}</p>
            <div class="go-src-row">
              <em
                v-for="source in item.sources"
                :key="source"
              >
                {{ source }}
              </em>
            </div>
          </div>
        </section>
      </aside>
    </div>
  </div>
</template>
