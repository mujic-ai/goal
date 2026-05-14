import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type {
  FrameAnchorKind,
  FrameAnchorRow,
  FrameExtractAnchorsInput,
  FrameExtractAnchorsOutput,
  FrameHighlight,
  FrameLoadOutput,
  FrameSaveBriefInput,
  FrameSaveBriefOutput,
} from '../../shared/types/frame'
import { getRepositories } from '../db/bootstrap'
import type { RowData } from '../db/repos/base'
import { createId } from '../id'
import { renderPromptTemplate } from '../prompt'
import { registerIpcHandler } from './register'

const highlightSchema = z.object({
  type: z.enum(['pick', 'keep']),
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
})

const loadFrameSchema = z.object({
  projectId: z.string().min(1),
})

const saveBriefSchema = z.object({
  projectId: z.string().min(1),
  body: z.string(),
  highlights: z.array(highlightSchema).optional(),
})

const extractAnchorsSchema = z.object({
  projectId: z.string().min(1),
  brief: z.string(),
  persist: z.boolean().optional(),
})

export function registerFrameHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.frame.load, loadFrameSchema, ({ projectId }) =>
    loadFrame(projectId),
  )

  registerIpcHandler(IPC_CHANNELS.frame.saveBrief, saveBriefSchema, (input) => saveBrief(input))

  registerIpcHandler(IPC_CHANNELS.frame.extractAnchors, extractAnchorsSchema, (input) =>
    extractAnchors(input),
  )
}

export function loadFrame(projectId: string): FrameLoadOutput {
  const repos = getRepositories()
  const brief =
    (repos.briefs.list({ project_id: projectId })[0] as unknown as FrameLoadOutput['brief']) ??
    null
  const anchors = repos.anchors.list({ project_id: projectId }) as unknown as FrameAnchorRow[]
  return { brief, anchors }
}

export function saveBrief(input: FrameSaveBriefInput): FrameSaveBriefOutput {
  const repos = getRepositories()
  const now = new Date().toISOString()
  const existing = repos.briefs.list({ project_id: input.projectId })[0]
  const highlights = input.highlights
    ? JSON.stringify(input.highlights)
    : String(existing?.highlights ?? '[]')
  const patch = {
    body: input.body,
    highlights,
    word_count: countBriefWords(input.body),
    saved_at: now,
  }

  const brief = existing
    ? repos.briefs.updateWithVersion(String(existing.id), patch, Number(existing.version))
    : repos.briefs.upsert({
        id: createId('B'),
        project_id: input.projectId,
        ...patch,
        version: 1,
      })

  return { brief: brief as unknown as FrameSaveBriefOutput['brief'] }
}

export function extractAnchors(input: FrameExtractAnchorsInput): FrameExtractAnchorsOutput {
  renderPromptTemplate({
    template: 'frame/extract-anchors',
    stage: 'frame',
    vars: { brief: input.brief },
  })

  const now = new Date().toISOString()
  const draft = draftFrameAnchors(input.projectId, input.brief, now)
  if (input.persist !== false) {
    persistAnchors(draft.anchors)
    saveBrief({
      projectId: input.projectId,
      body: input.brief,
      highlights: draft.highlights,
    })
  }
  return draft
}

export function draftFrameAnchors(
  projectId: string,
  brief: string,
  now = new Date().toISOString(),
): FrameExtractAnchorsOutput {
  const hasLateCancel = /24h|取消率|取消订单/.test(brief)
  const hasWeekendPeak = /周末|晚高峰/.test(brief)
  const hasRealUser = /真实有事|误罚|被罚/.test(brief)
  const hasScope = /三周|灰度|不重写|只动/.test(brief)
  const goalTitle = hasLateCancel ? '降低 24h 内取消订单占比' : titleFromBrief(brief)
  const boundaryBits = [
    hasWeekendPeak ? '周末晚高峰' : '',
    hasRealUser ? '真实有事用户' : '',
    hasLateCancel || /商家/.test(brief) ? '商家拒单' : '',
    hasScope ? '三周灰度' : '',
  ].filter(Boolean)
  const boundaryTitle =
    boundaryBits.length > 0
      ? boundaryBits.join('、')
      : '当前对象、工程范围与交付节奏需要先收束'
  const unknownTitle = hasLateCancel || /VIP|权益/.test(brief)
    ? '取消率口径、惩罚口径、VIP 权益影响仍待分析'
    : '取消率口径、惩罚口径、影响范围仍待分析'

  const anchors: FrameAnchorRow[] = [
    makeAnchor(projectId, 'BIG_GOAL', 'G0', goalTitle, '方向，不是拆解结论。', 1, 0, now),
    makeAnchor(projectId, 'BOUNDARY', 'B1', boundaryTitle, '先作为约束材料进入 02。', 0, 1, now),
    makeAnchor(projectId, 'UNKNOWN', 'Q', unknownTitle, '现在写成 KR 或 NG 都太早。', 0, 2, now),
  ]

  const highlights = findHighlights(brief)
  return {
    anchors,
    highlights,
    narration: `我先不拆小目标，只摘出 ${anchors.filter((a) => a.kind === 'BIG_GOAL').length} 个大目标、${boundaryBits.length || 1} 条边界线索和 3 个待分析疑问。`,
  }
}

function persistAnchors(anchors: FrameAnchorRow[]): void {
  const repos = getRepositories()
  for (const anchor of anchors) {
    const existing = repos.anchors.get(anchor.id) as RowData | null
    repos.anchors.upsert({
      ...anchor,
      created_at: String(existing?.created_at ?? anchor.created_at),
      fresh: anchor.kind === 'BIG_GOAL' ? 1 : 0,
      deleted_at: null,
    })
  }
}

function makeAnchor(
  projectId: string,
  kind: FrameAnchorKind,
  idx: string,
  title: string,
  body: string,
  fresh: 0 | 1,
  ord: number,
  now: string,
): FrameAnchorRow {
  return {
    id: `A_${projectId}_${idx}`,
    project_id: projectId,
    kind,
    idx,
    title,
    body,
    fresh,
    ord,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  }
}

function findHighlights(brief: string): FrameHighlight[] {
  const phrases = [
    '24h 内取消率',
    '大头是周末晚高峰的「冲动下单又反悔」',
    '下单 1h 后取消要承担一些成本',
    '不能让真实有事的用户被罚到',
    '不重写订单详情页',
  ]
  return phrases.flatMap((phrase) => {
    const start = brief.indexOf(phrase)
    return start >= 0 ? [{ type: 'pick' as const, start, end: start + phrase.length }] : []
  })
}

function titleFromBrief(brief: string): string {
  const sentence = brief
    .split(/[。！？\n]/)
    .map((part) => part.trim())
    .find(Boolean)
  if (!sentence) {
    return '梳理项目目标'
  }
  return sentence.length > 28 ? `${sentence.slice(0, 28)}...` : sentence
}

export function countBriefWords(body: string): number {
  return body.replace(/\s/g, '').length
}
