export type PreflightRuleId =
  | 'req-binding'
  | 'struct-binding'
  | 'api-referenced'
  | 'request-signature'
  | 'no-orphan-rule'
  | 'acceptance-covers-frame'
  | 'no-conflict'

export type StageCheckStatus = 'ok' | 'warnings' | 'blockers'

export interface PreflightRunInput {
  projectId: string
}

export interface PreflightStageCheckInput {
  projectId: string
  stageId: string
}

export interface PreflightDetail {
  id: string
  title: string
  message: string
  route: string
  severity: 'blocker' | 'warning'
  targetId?: string
}

export interface PreflightItem {
  id: PreflightRuleId
  label: string
  passed: boolean
  passed_n: number
  total: number
  details: PreflightDetail[]
  ran_at: string
}

export interface PreflightReport {
  projectId: string
  ranAt: string
  passed: boolean
  items: PreflightItem[]
  blockers: PreflightDetail[]
}

export interface PreflightStageCheckReport {
  projectId: string
  stageId: string
  status: StageCheckStatus
  blockers: PreflightDetail[]
  warnings: PreflightDetail[]
}
