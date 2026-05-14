import type { ColumnType, Generated, Kysely } from 'kysely'

export type SqliteBoolean = 0 | 1
export type JsonText = string
export type TimestampText = string

export interface ProjectsTable {
  id: string
  name: string
  goal: string | null
  current_stage: string
  is_seed: SqliteBoolean
  created_at: TimestampText
  updated_at: TimestampText
  deleted_at: TimestampText | null
}

export interface StagesTable {
  id: string
  no: string
  short_name: string
  zh_name: string
  en_name: string
  ord: number
}

export interface BriefsTable {
  id: string
  project_id: string
  body: string
  highlights: JsonText
  word_count: number
  saved_at: TimestampText
  version: number
}

export interface AnchorsTable {
  id: string
  project_id: string
  kind: string
  idx: string
  title: string
  body: string | null
  fresh: SqliteBoolean
  ord: number
  created_at: TimestampText
  updated_at: TimestampText
  deleted_at: TimestampText | null
}

export interface NodesTable {
  id: string
  project_id: string
  col: string
  kind: string
  state: string | null
  title: string
  body: string | null
  pos_y: number
  height: number
  extra: JsonText
  created_at: TimestampText
  updated_at: TimestampText
  version: number
  deleted_at: TimestampText | null
}

export interface EdgesTable {
  id: string
  project_id: string
  from_node: string
  to_node: string
  weight: number
  tone: string | null
  created_at: TimestampText
  updated_at: TimestampText
  deleted_at: TimestampText | null
}

export interface RequirementDraftsTable {
  id: string
  project_id: string
  source_node: string
  name: string
  priority: string
  one_liner: string | null
  background: string | null
  what_to_do: string | null
  boundary: string | null
  prd_score: number
  status: string
  created_at: TimestampText
  updated_at: TimestampText
  version: number
}

export interface RequirementsTable {
  id: string
  project_id: string
  draft_id: string | null
  title: string
  conclusion: string | null
  demand: string | null
  priority: string
  state: string
  importance: number
  urgency: number
  axis_method: string
  locked_at: TimestampText | null
  created_at: TimestampText
  updated_at: TimestampText
  version: number
  deleted_at: TimestampText | null
}

export interface ReqSourcesTable {
  req_id: string
  source_id: string
  source_kind: string
  is_shared: SqliteBoolean
}

export interface DecisionsTable {
  id: string
  project_id: string
  title: string
  body: string | null
  created_at: TimestampText
  updated_at: TimestampText
}

export interface AcceptanceItemsTable {
  id: string
  draft_id: string | null
  req_id: string | null
  text: string
  checked: SqliteBoolean
  ord: number
}

export interface StructureNodesTable {
  id: string
  project_id: string
  kind: string
  title: string
  description: string | null
  fields: JsonText
  pos_x: number
  pos_y: number
  created_at: TimestampText
  updated_at: TimestampText
  version: number
  deleted_at: TimestampText | null
}

export interface StructureEdgesTable {
  id: string
  project_id: string
  from_node: string
  to_node: string
  label: string | null
  side_from: string | null
  side_to: string | null
  created_at: TimestampText
  updated_at: TimestampText
  deleted_at: TimestampText | null
}

export interface StructureReqBindingsTable {
  structure_node_id: string
  req_id: string
  decision_ids: JsonText
}

export interface PageNodesTable {
  id: string
  project_id: string
  kind: string
  title: string
  caption: string | null
  meta: string | null
  pos_x: number
  pos_y: number
  mini_ui: string | null
  selected: SqliteBoolean
  created_at: TimestampText
  updated_at: TimestampText
  version: number
  deleted_at: TimestampText | null
}

export interface FlowEdgesTable {
  id: string
  project_id: string
  from_node: string
  to_node: string
  label: string | null
  result: string | null
  lane: string | null
  path_d: string | null
  created_at: TimestampText
  updated_at: TimestampText
  deleted_at: TimestampText | null
}

export interface PageReqBindingsTable {
  page_node_id: string
  req_id: string
  contract: string | null
}

export interface DeliverableDocsTable {
  id: string
  project_id: string
  kind: string
  filename: string
  content: string
  meta: JsonText
  generated_at: TimestampText
  version: number
}

export interface PreflightResultsTable {
  id: string
  project_id: string
  rule_id: string
  passed: SqliteBoolean
  passed_n: number
  total: number
  details: JsonText
  ran_at: TimestampText
}

export interface PromptOutputsTable {
  id: string
  project_id: string
  kind: string
  body: string
  generated_at: TimestampText
}

export interface AttachmentsTable {
  id: string
  project_id: string
  draft_id: string | null
  filename: string
  type: string | null
  meta: string | null
  url: string | null
  rel_path: string | null
  state: string
  created_at: TimestampText
}

export interface CopilotMessagesTable {
  id: string
  project_id: string
  stage: string
  role: string
  body: string
  suggestion: JsonText | null
  context_ref: string | null
  created_at: TimestampText
}

export interface ConfigEntriesTable {
  key: string
  value: JsonText
  updated_at: TimestampText
}

export interface SeedMetaTable {
  key: string
  value: string
}

export interface MigrationsTable {
  id: Generated<number>
  name: string
  applied_at: ColumnType<TimestampText, TimestampText | undefined, never>
}

export interface AtlasDatabaseSchema {
  projects: ProjectsTable
  stages: StagesTable
  briefs: BriefsTable
  anchors: AnchorsTable
  nodes: NodesTable
  edges: EdgesTable
  requirement_drafts: RequirementDraftsTable
  requirements: RequirementsTable
  req_sources: ReqSourcesTable
  decisions: DecisionsTable
  acceptance_items: AcceptanceItemsTable
  structure_nodes: StructureNodesTable
  structure_edges: StructureEdgesTable
  structure_req_bindings: StructureReqBindingsTable
  page_nodes: PageNodesTable
  flow_edges: FlowEdgesTable
  page_req_bindings: PageReqBindingsTable
  deliverable_docs: DeliverableDocsTable
  preflight_results: PreflightResultsTable
  prompt_outputs: PromptOutputsTable
  attachments: AttachmentsTable
  copilot_messages: CopilotMessagesTable
  config_entries: ConfigEntriesTable
  seed_meta: SeedMetaTable
  migrations: MigrationsTable
}

export type AtlasKysely = Kysely<AtlasDatabaseSchema>

