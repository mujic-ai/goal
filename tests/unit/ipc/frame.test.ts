import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  closeMainDatabase,
  getRepositories,
  initializeMainDatabase,
} from '../../../src/main/db/bootstrap'
import { countBriefWords, draftFrameAnchors, extractAnchors } from '../../../src/main/ipc/frame'

const tempDirs: string[] = []

afterEach(async () => {
  await closeMainDatabase()
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

describe('frame IPC helpers', () => {
  it('drafts frame anchors and highlights from the prototype brief', () => {
    const brief =
      '我们订单台账里现在最难看的指标是 24h 内取消率，最近三个月一直爬升。大头是周末晚高峰的「冲动下单又反悔」，但不能让真实有事的用户被罚到。这次不重写订单详情页，三周内能上灰度。'

    const output = draftFrameAnchors('P_FRAME', brief, '2026-05-14T00:00:00.000Z')

    expect(output.anchors.map((anchor) => anchor.kind)).toEqual([
      'BIG_GOAL',
      'BOUNDARY',
      'UNKNOWN',
    ])
    expect(output.anchors[0].title).toBe('降低 24h 内取消订单占比')
    expect(output.highlights.length).toBeGreaterThanOrEqual(2)
    expect(countBriefWords(brief)).toBeGreaterThan(50)
  })

  it('persists extracted anchors and the saved brief', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'atlas-frame-'))
    tempDirs.push(dir)
    initializeMainDatabase(dir)
    const now = new Date().toISOString()
    getRepositories().projects.upsert({
      id: 'P_FRAME',
      name: 'Frame project',
      goal: null,
      current_stage: 'frame',
      is_seed: 0,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    })

    const brief =
      '我们订单台账里现在最难看的指标是 24h 内取消率，最近三个月一直爬升。大头是周末晚高峰的「冲动下单又反悔」，但不能让真实有事的用户被罚到。这次不重写订单详情页，三周内能上灰度。'
    extractAnchors({ projectId: 'P_FRAME', brief, persist: true })

    expect(getRepositories().briefs.list({ project_id: 'P_FRAME' })[0]?.word_count).toBe(
      countBriefWords(brief),
    )
    expect(getRepositories().anchors.list({ project_id: 'P_FRAME' })).toHaveLength(3)
  })
})
