export type PageNodeKind = 'page' | 'action' | 'request' | 'condition' | 'state' | 'branch'

export interface PageNodeRow {
  id: string
  project_id: string
  kind: PageNodeKind | string
  title: string
  caption: string | null
  meta: string | null
  pos_x: number
  pos_y: number
  mini_ui: string | null
  selected: 0 | 1
  created_at: string
  updated_at: string
  version: number
  deleted_at: string | null
}

export interface FlowEdgeRow {
  id: string
  project_id: string
  from_node: string
  to_node: string
  label: string | null
  result: string | null
  lane: string | null
  path_d: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface PageReqBindingRow {
  page_node_id: string
  req_id: string
  contract: string | null
}

export interface StoryboardRequirementAnchor {
  id: string
  title: string
  from: string
  binds: string
}

export interface StoryboardGraph {
  nodes: PageNodeRow[]
  edges: FlowEdgeRow[]
  bindings: PageReqBindingRow[]
  requirements: StoryboardRequirementAnchor[]
  structureApis: string[]
}

export interface StoryboardListGraphInput {
  projectId: string
}

export interface StoryboardUpsertNodeInput {
  projectId: string
  node: Partial<PageNodeRow> & Pick<PageNodeRow, 'id' | 'kind' | 'title'>
  bindings?: PageReqBindingRow[]
}

export interface StoryboardUpsertEdgeInput {
  projectId: string
  edge: Partial<FlowEdgeRow> & Pick<FlowEdgeRow, 'id' | 'from_node' | 'to_node'>
}

export interface StoryboardSelectPageInput {
  projectId: string
  pageNodeId: string | null
}
