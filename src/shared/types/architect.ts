export type StructureKind = 'table' | 'service' | 'api' | 'event' | 'rule'
export type StructurePortSide = 'l' | 'r' | 't' | 'b'

export interface StructureNodeRow {
  id: string
  project_id: string
  kind: StructureKind | string
  title: string
  description: string | null
  fields: string
  pos_x: number
  pos_y: number
  created_at: string
  updated_at: string
  version: number
  deleted_at: string | null
}

export interface StructureEdgeRow {
  id: string
  project_id: string
  from_node: string
  to_node: string
  label: string | null
  side_from: StructurePortSide | string | null
  side_to: StructurePortSide | string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface StructureReqBindingRow {
  structure_node_id: string
  req_id: string
  decision_ids: string
}

export interface ArchitectRequirementAnchor {
  id: string
  title: string
  source: string
  output: string
}

export interface ArchitectGraph {
  nodes: StructureNodeRow[]
  edges: StructureEdgeRow[]
  bindings: StructureReqBindingRow[]
  requirements: ArchitectRequirementAnchor[]
}

export interface ArchitectListGraphInput {
  projectId: string
}

export interface ArchitectUpsertNodeInput {
  projectId: string
  node: Partial<StructureNodeRow> & Pick<StructureNodeRow, 'id' | 'kind' | 'title'>
  bindings?: StructureReqBindingRow[]
}

export interface ArchitectUpsertEdgeInput {
  projectId: string
  edge: Partial<StructureEdgeRow> & Pick<StructureEdgeRow, 'id' | 'from_node' | 'to_node'>
}

export interface ArchitectAutogenFromContractInput {
  projectId: string
}
