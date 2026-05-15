export interface BrainstormNodeRow {
  id: string
  project_id: string
  col: string
  kind: string
  state: string | null
  title: string
  body: string | null
  pos_y: number
  height: number
  extra: string
  created_at: string
  updated_at: string
  version: number
  deleted_at: string | null
}

export interface BrainstormEdgeRow {
  id: string
  project_id: string
  from_node: string
  to_node: string
  weight: number
  tone: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface BrainstormListGraphInput {
  projectId: string
}

export interface BrainstormGraph {
  nodes: BrainstormNodeRow[]
  edges: BrainstormEdgeRow[]
}

export interface BrainstormUpsertNodeInput {
  projectId: string
  node: Partial<BrainstormNodeRow> & Pick<BrainstormNodeRow, 'id' | 'col' | 'kind' | 'title'>
}

export interface BrainstormUpsertEdgeInput {
  projectId: string
  edge: Partial<BrainstormEdgeRow> & Pick<BrainstormEdgeRow, 'id' | 'from_node' | 'to_node'>
}

export interface BrainstormDeleteNodeInput {
  projectId: string
  nodeId: string
}

export interface BrainstormDeleteEdgeInput {
  projectId: string
  edgeId: string
}

export interface GeneratedObjectiveNode {
  idx: string
  text: string
  source: string
  krs: string[]
  ngs: string[]
  children: GeneratedObjectiveNode[]
}

export interface GeneratedRequirement {
  id: string
  sourceNode: string
  title: string
  state: string
  sources: string[]
  body: string
}

export interface BrainstormGenerateOutputsInput {
  projectId: string
}

export interface BrainstormGenerateOutputsOutput {
  tree: GeneratedObjectiveNode[]
  requirements: GeneratedRequirement[]
  pack: {
    requirements: number
    kr: number
    ng: number
    pending: number
    roots: number
    objectives: number
  }
}
