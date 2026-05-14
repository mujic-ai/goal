export type StageId =
  | 'overview'
  | 'frame'
  | 'brainstorm'
  | 'decide'
  | 'architect'
  | 'storyboard'
  | 'handoff'

export interface StageNavItem {
  id: StageId
  no: string
  shortName: string
  zhName: string
  enName: string
  path: string
}
