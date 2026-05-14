import type { StageId } from './stage'

export interface OverviewSummaryInput {
  projectId: string
}

export interface OverviewStatSummary {
  goal: string
  successCriteriaCount: number
  journeyProgress: number
  blockingIssues: number
  handoffReady: number
}

export interface OverviewStationSummary {
  id: Exclude<StageId, 'overview'>
  no: string
  short: string
  name: string
  path: string
  progress: number
  blocked: number
  cards: number
  state: 'done' | 'now' | 'warn' | 'todo'
  summary: string
}

export interface OverviewBlockerSummary {
  id: string
  stageNo: string
  stageName: string
  title: string
  detail: string
  route: string
  targetId?: string
}

export interface OverviewDeliverableSummary {
  kind: 'contract' | 'graph' | 'acceptance'
  filename: string
  status: 'READY' | 'PENDING'
}

export interface OverviewSummary {
  projectId: string
  currentStage: Exclude<StageId, 'overview'>
  stats: OverviewStatSummary
  stations: OverviewStationSummary[]
  blockers: OverviewBlockerSummary[]
  deliverables: OverviewDeliverableSummary[]
}
