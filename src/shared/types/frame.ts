export type FrameAnchorKind = 'BIG_GOAL' | 'BOUNDARY' | 'UNKNOWN'
export type FrameHighlightType = 'pick' | 'keep'

export interface FrameHighlight {
  type: FrameHighlightType
  start: number
  end: number
}

export interface FrameBriefRow {
  id: string
  project_id: string
  body: string
  highlights: string
  word_count: number
  saved_at: string
  version: number
}

export interface FrameAnchorRow {
  id: string
  project_id: string
  kind: FrameAnchorKind
  idx: string
  title: string
  body: string | null
  fresh: 0 | 1
  ord: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface FrameLoadInput {
  projectId: string
}

export interface FrameLoadOutput {
  brief: FrameBriefRow | null
  anchors: FrameAnchorRow[]
}

export interface FrameSaveBriefInput {
  projectId: string
  body: string
  highlights?: FrameHighlight[]
}

export interface FrameSaveBriefOutput {
  brief: FrameBriefRow
}

export interface FrameExtractAnchorsInput {
  projectId: string
  brief: string
  persist?: boolean
}

export interface FrameExtractAnchorsOutput {
  anchors: FrameAnchorRow[]
  highlights: FrameHighlight[]
  narration: string
}
