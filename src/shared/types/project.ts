export interface ProjectRow {
  id: string
  name: string
  goal: string | null
  current_stage: string
  is_seed: 0 | 1
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface ProjectCreateInput {
  name: string
  goal?: string | null
}
