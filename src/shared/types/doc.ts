export type DeliverableKind = 'contract' | 'graph' | 'acceptance'

export interface GenerateDocInput {
  projectId: string
}

export interface DeliverableDocRow {
  id: string
  project_id: string
  kind: DeliverableKind | string
  filename: string
  content: string
  meta: string
  generated_at: string
  version: number
}

export interface ContractOutlineItem {
  id: string
  no: string
  title: string
  count: number
}

export interface GenerateContractOutput {
  markdown: string
  outline: ContractOutlineItem[]
  meta: Record<string, unknown>
  row: DeliverableDocRow
}

export interface GraphDocumentV2 {
  schema: 'v2'
  project: Record<string, unknown>
  requirements: Record<string, unknown>[]
  structure: {
    nodes: Record<string, unknown>[]
    edges: Record<string, unknown>[]
    bindings: Record<string, unknown>[]
  }
  storyboard: {
    nodes: Record<string, unknown>[]
    edges: Record<string, unknown>[]
    bindings: Record<string, unknown>[]
  }
}

export interface GenerateGraphOutput {
  graph: GraphDocumentV2
  json: string
  row: DeliverableDocRow
}

export interface GenerateAcceptanceOutput {
  markdown: string
  items: string[]
  row: DeliverableDocRow
}
