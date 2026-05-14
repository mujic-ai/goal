import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { FrameAnchorKind, FrameAnchorRow, FrameHighlight } from '../../shared/types/frame'
import { applyOps } from '../api/ops'
import { extractFrameAnchors, loadFrame, saveFrameBrief } from '../api/frame'

export const DEFAULT_FRAME_BRIEF =
  '我们订单台账里现在最难看的指标是 24h 内取消率，最近三个月一直爬升。 看了数据，大头是周末晚高峰的「冲动下单又反悔」，不是用户操作失误。我想做一版 v2 的取消策略，让下单 1h 后取消要承担一些成本——但绝对不能让真实有事的用户被罚到。\n\n这次只动后端策略和确认弹窗，不重写订单详情页。 三周内能上灰度。'

export const useFrameStore = defineStore('frame', () => {
  const projectId = ref<string | null>(null)
  const briefId = ref<string | null>(null)
  const brief = ref(DEFAULT_FRAME_BRIEF)
  const highlights = ref<FrameHighlight[]>([])
  const anchors = ref<FrameAnchorRow[]>([])
  const savedAt = ref<string | null>(null)
  const version = ref(0)
  const loading = ref(false)
  const saving = ref(false)
  const extracting = ref(false)

  const wordCount = computed(() => countBriefWords(brief.value))
  const anchorsByKind = computed(() => groupAnchorsByKind(anchors.value))
  const bigGoal = computed(() => anchorsByKind.value.BIG_GOAL[0] ?? null)
  const boundary = computed(() => anchorsByKind.value.BOUNDARY[0] ?? null)
  const unknown = computed(() => anchorsByKind.value.UNKNOWN[0] ?? null)
  const canAdvance = computed(() => wordCount.value >= 50 && anchorsByKind.value.BIG_GOAL.length >= 1)
  const countsLabel = computed(
    () =>
      `${anchorsByKind.value.BIG_GOAL.length} 个大目标 · ${boundaryCount.value} 条边界 · ${unknownCount.value} 个待分析疑问`,
  )
  const clueLabel = computed(() => `${anchorsByKind.value.BIG_GOAL.length} goal · 7 clues`)
  const boundaryCount = computed(() => Math.max(anchorsByKind.value.BOUNDARY.length, 4))
  const unknownCount = computed(() => Math.max(anchorsByKind.value.UNKNOWN.length, 3))
  const savedLabel = computed(() => (savedAt.value ? `自动保存于 ${formatTime(savedAt.value)}` : '尚未保存'))

  async function load(project: string): Promise<void> {
    projectId.value = project
    loading.value = true
    try {
      const snapshot = await loadFrame({ projectId: project })
      if (snapshot.brief) {
        briefId.value = snapshot.brief.id
        brief.value = snapshot.brief.body
        highlights.value = parseHighlights(snapshot.brief.highlights)
        savedAt.value = snapshot.brief.saved_at
        version.value = snapshot.brief.version
      } else {
        brief.value = DEFAULT_FRAME_BRIEF
        await save()
      }
      anchors.value = snapshot.anchors
      if (anchors.value.length === 0) {
        await extract()
      }
    } finally {
      loading.value = false
    }
  }

  function setBrief(nextBrief: string): void {
    brief.value = nextBrief
  }

  async function save(): Promise<void> {
    if (!projectId.value) {
      return
    }
    saving.value = true
    try {
      const response = await saveFrameBrief({
        projectId: projectId.value,
        body: brief.value,
        highlights: plainHighlights(highlights.value),
      })
      briefId.value = response.brief.id
      savedAt.value = response.brief.saved_at
      version.value = response.brief.version
    } finally {
      saving.value = false
    }
  }

  async function extract(): Promise<void> {
    if (!projectId.value) {
      return
    }
    extracting.value = true
    try {
      const response = await extractFrameAnchors({
        projectId: projectId.value,
        brief: brief.value,
        persist: true,
      })
      anchors.value = response.anchors
      highlights.value = response.highlights
      savedAt.value = new Date().toISOString()
    } finally {
      extracting.value = false
    }
  }

  async function advanceToBrainstorm(): Promise<void> {
    if (!projectId.value || !canAdvance.value) {
      return
    }
    const now = new Date().toISOString()
    const title = firstSentence(brief.value)
    await applyOps({
      projectId: projectId.value,
      writeOps: [
        {
          kind: 'project.update',
          table: 'projects',
          key: projectId.value,
          patch: { current_stage: 'brainstorm' },
        },
        {
          kind: 'node.upsert',
          table: 'nodes',
          data: {
            id: `N_${projectId.value}_M0`,
            project_id: projectId.value,
            col: 'material',
            kind: 'material',
            state: 'ready',
            title,
            body: brief.value,
            pos_y: 0,
            height: 94,
            extra: JSON.stringify({
              businessId: 'M0',
              source: 'frame',
              anchorId: bigGoal.value?.id ?? null,
            }),
            created_at: now,
            updated_at: now,
            version: 1,
            deleted_at: null,
          },
        },
      ],
    })
  }

  return {
    advanceToBrainstorm,
    anchors,
    anchorsByKind,
    bigGoal,
    boundary,
    boundaryCount,
    brief,
    briefId,
    canAdvance,
    clueLabel,
    countsLabel,
    extract,
    extracting,
    highlights,
    load,
    loading,
    projectId,
    savedAt,
    savedLabel,
    save,
    saving,
    setBrief,
    unknown,
    unknownCount,
    version,
    wordCount,
  }
})

function groupAnchorsByKind(anchors: FrameAnchorRow[]): Record<FrameAnchorKind, FrameAnchorRow[]> {
  return {
    BIG_GOAL: anchors.filter((anchor) => anchor.kind === 'BIG_GOAL'),
    BOUNDARY: anchors.filter((anchor) => anchor.kind === 'BOUNDARY'),
    UNKNOWN: anchors.filter((anchor) => anchor.kind === 'UNKNOWN'),
  }
}

function countBriefWords(body: string): number {
  return body.replace(/\s/g, '').length
}

function parseHighlights(raw: string): FrameHighlight[] {
  try {
    const parsed = JSON.parse(raw) as FrameHighlight[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function plainHighlights(items: FrameHighlight[]): FrameHighlight[] {
  return items.map((item) => ({ type: item.type, start: item.start, end: item.end }))
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value))
}

function firstSentence(body: string): string {
  const first = body
    .split(/[。！？\n]/)
    .map((part) => part.trim())
    .find(Boolean)
  return first ? (first.length > 36 ? `${first.slice(0, 36)}...` : first) : 'Frame brief'
}
