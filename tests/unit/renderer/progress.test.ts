import { describe, expect, it } from 'vitest'
import { calculateStageProgress } from '../../../src/renderer/services/progress'

describe('progressService', () => {
  it('marks frame complete only after brief and all anchor kinds exist', () => {
    expect(
      calculateStageProgress('frame', {
        briefWordCount: 60,
        anchorsByKind: { BIG_GOAL: 1, BOUNDARY: 1, UNKNOWN: 1 },
      }),
    ).toEqual({ progress: 100, blocked: 0 })

    expect(
      calculateStageProgress('frame', {
        briefWordCount: 20,
        anchorsByKind: { BIG_GOAL: 1 },
      }),
    ).toEqual({ progress: 0, blocked: 1 })
  })

  it('computes requirement coverage for architect and storyboard', () => {
    expect(
      calculateStageProgress('architect', {
        totalRequirementCount: 4,
        requirementsWithStructureCount: 3,
      }),
    ).toEqual({ progress: 75, blocked: 1 })

    expect(
      calculateStageProgress('storyboard', {
        totalRequirementCount: 2,
        requirementsWithPageCount: 2,
      }),
    ).toEqual({ progress: 100, blocked: 0 })
  })
})
