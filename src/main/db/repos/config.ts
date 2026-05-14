import type { TableRepositoryConfig } from './base'

export const REPOSITORY_CONFIGS = [
  { name: 'projects', table: 'projects', hasDeletedAt: true, defaultOrderBy: 'updated_at' },
  { name: 'stages', table: 'stages', defaultOrderBy: 'ord' },
  { name: 'briefs', table: 'briefs', hasVersion: true },
  { name: 'anchors', table: 'anchors', hasDeletedAt: true, defaultOrderBy: 'ord' },
  { name: 'nodes', table: 'nodes', hasDeletedAt: true, hasVersion: true, defaultOrderBy: 'pos_y' },
  { name: 'edges', table: 'edges', hasDeletedAt: true, defaultOrderBy: 'created_at' },
  { name: 'requirement_drafts', table: 'requirement_drafts', hasVersion: true },
  {
    name: 'requirements',
    table: 'requirements',
    hasDeletedAt: true,
    hasVersion: true,
    defaultOrderBy: 'created_at',
  },
  { name: 'req_sources', table: 'req_sources', primaryKey: ['req_id', 'source_id'] },
  { name: 'decisions', table: 'decisions', defaultOrderBy: 'created_at' },
  { name: 'acceptance_items', table: 'acceptance_items', defaultOrderBy: 'ord' },
  {
    name: 'structure_nodes',
    table: 'structure_nodes',
    hasDeletedAt: true,
    hasVersion: true,
    defaultOrderBy: 'pos_y',
  },
  { name: 'structure_edges', table: 'structure_edges', hasDeletedAt: true },
  {
    name: 'structure_req_bindings',
    table: 'structure_req_bindings',
    primaryKey: ['structure_node_id', 'req_id'],
  },
  {
    name: 'page_nodes',
    table: 'page_nodes',
    hasDeletedAt: true,
    hasVersion: true,
    defaultOrderBy: 'pos_y',
  },
  { name: 'flow_edges', table: 'flow_edges', hasDeletedAt: true },
  { name: 'page_req_bindings', table: 'page_req_bindings', primaryKey: ['page_node_id', 'req_id'] },
  { name: 'deliverable_docs', table: 'deliverable_docs', hasVersion: true },
  { name: 'preflight_results', table: 'preflight_results', defaultOrderBy: 'ran_at' },
  { name: 'prompt_outputs', table: 'prompt_outputs', defaultOrderBy: 'generated_at' },
  { name: 'attachments', table: 'attachments', defaultOrderBy: 'created_at' },
  { name: 'copilot_messages', table: 'copilot_messages', defaultOrderBy: 'created_at' },
  { name: 'config_entries', table: 'config_entries', primaryKey: 'key' },
  { name: 'seed_meta', table: 'seed_meta', primaryKey: 'key' },
] as const satisfies readonly TableRepositoryConfig[]

export type RepositoryName = (typeof REPOSITORY_CONFIGS)[number]['name']
