export type SuggestionTag =
  | 'CONFIDENT'
  | 'READY'
  | 'SUGGEST'
  | 'CLARIFY'
  | 'WEAK'
  | 'TRACE'
  | 'PREFLIGHT'
  | 'PROMPT'
  | 'BRANCH'
  | 'Q'
  | `Q${number}`

export interface SuggestionAction {
  id: string
  label: string
  intent?: 'navigate' | 'apply' | 'copy' | 'custom'
  payload?: Record<string, unknown>
}

export interface WriteOp {
  kind: string
  table: string
  data?: Record<string, unknown>
  key?: string | Record<string, unknown>
  patch?: Record<string, unknown>
  previousVersion?: number
}

export interface LuiSuggestion {
  id: string
  title: string
  tag: SuggestionTag | string
  body: string
  acceptLabel?: string
  ignoreLabel?: string
  actions?: SuggestionAction[]
  sources?: string[]
  writeOps?: WriteOp[]
}

export interface LuiOutput {
  suggestions?: LuiSuggestion[]
  narration?: string
  context?: Record<string, unknown>
}

export interface ApplyOpsInput {
  projectId?: string
  suggestionId?: string
  writeOps: WriteOp[]
}

export interface ApplyOpsResponse {
  applied: number
  results: unknown[]
}
