import type { StageId } from '../../shared/types/stage'

export interface StageProgressSnapshot {
  briefWordCount?: number
  anchorsByKind?: Partial<Record<'BIG_GOAL' | 'BOUNDARY' | 'UNKNOWN', number>>
  brainstormColumnsWithNodes?: number
  brainstormDemandCount?: number
  lockedRequirementCount?: number
  totalRequirementCount?: number
  requirementsWithStructureCount?: number
  requirementsWithPageCount?: number
  deliverableDocCount?: number
  preflightPassed?: boolean
}

export interface StageProgress {
  progress: number
  blocked: number
}

export const PROTOTYPE_STAGE_PROGRESS: Record<Exclude<StageId, 'overview'>, StageProgress> = {
  frame: { progress: 100, blocked: 0 },
  brainstorm: { progress: 100, blocked: 0 },
  decide: { progress: 100, blocked: 0 },
  architect: { progress: 74, blocked: 0 },
  storyboard: { progress: 56, blocked: 1 },
  handoff: { progress: 24, blocked: 0 },
}

export function calculateStageProgress(
  stage: Exclude<StageId, 'overview'>,
  snapshot: StageProgressSnapshot,
): StageProgress {
  if (stage === 'frame') {
    const anchors = snapshot.anchorsByKind ?? {}
    const done =
      (snapshot.briefWordCount ?? 0) >= 50 &&
      (anchors.BIG_GOAL ?? 0) >= 1 &&
      (anchors.BOUNDARY ?? 0) >= 1 &&
      (anchors.UNKNOWN ?? 0) >= 1
    return { progress: done ? 100 : 0, blocked: done ? 0 : 1 }
  }

  if (stage === 'brainstorm') {
    const done =
      (snapshot.brainstormColumnsWithNodes ?? 0) >= 6 && (snapshot.brainstormDemandCount ?? 0) >= 1
    return { progress: done ? 100 : 50, blocked: done ? 0 : 1 }
  }

  if (stage === 'decide') {
    const done = (snapshot.lockedRequirementCount ?? 0) >= 1
    return { progress: done ? 100 : 40, blocked: done ? 0 : 1 }
  }

  if (stage === 'architect') {
    const total = snapshot.totalRequirementCount ?? 0
    const covered = snapshot.requirementsWithStructureCount ?? 0
    const done = total > 0 && covered >= total
    return {
      progress: done ? 100 : total > 0 ? Math.round((covered / total) * 100) : 0,
      blocked: done ? 0 : 1,
    }
  }

  if (stage === 'storyboard') {
    const total = snapshot.totalRequirementCount ?? 0
    const covered = snapshot.requirementsWithPageCount ?? 0
    const done = total > 0 && covered >= total
    return {
      progress: done ? 100 : total > 0 ? Math.round((covered / total) * 100) : 0,
      blocked: done ? 0 : 1,
    }
  }

  const done = (snapshot.deliverableDocCount ?? 0) >= 3 && snapshot.preflightPassed === true
  return { progress: done ? 100 : 24, blocked: done ? 0 : 1 }
}
