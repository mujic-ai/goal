import { getRepositories } from '../db/bootstrap'
import type { RowData } from '../db/repos/base'

export interface ProjectSnapshot {
  acceptanceItems: RowData[]
  decisions: RowData[]
  flowEdges: RowData[]
  pageBindings: RowData[]
  pageNodes: RowData[]
  project: RowData
  reqSources: RowData[]
  requirements: RowData[]
  structureBindings: RowData[]
  structureEdges: RowData[]
  structureNodes: RowData[]
}

export function collectProjectSnapshot(projectId: string): ProjectSnapshot {
  const repos = getRepositories()
  const project = repos.projects.get(projectId)
  if (!project) {
    throw new Error(`Project not found: ${projectId}`)
  }
  const requirements = sortRows(repos.requirements.list({ project_id: projectId }))
  const reqIds = new Set(requirements.map((row) => String(row.id)))
  const structureNodes = sortRows(repos.structure_nodes.list({ project_id: projectId }))
  const structureNodeIds = new Set(structureNodes.map((row) => String(row.id)))
  const pageNodes = sortRows(repos.page_nodes.list({ project_id: projectId }))
  const pageNodeIds = new Set(pageNodes.map((row) => String(row.id)))

  return {
    acceptanceItems: sortRows(
      repos.acceptance_items.list().filter((row) => reqIds.has(String(row.req_id))),
      'ord',
    ),
    decisions: sortRows(repos.decisions.list({ project_id: projectId })),
    flowEdges: sortRows(repos.flow_edges.list({ project_id: projectId })),
    pageBindings: sortRows(
      repos.page_req_bindings.list().filter((row) => pageNodeIds.has(String(row.page_node_id))),
      'page_node_id',
    ),
    pageNodes,
    project,
    reqSources: sortRows(
      repos.req_sources.list().filter((row) => reqIds.has(String(row.req_id))),
      'req_id',
    ),
    requirements,
    structureBindings: sortRows(
      repos.structure_req_bindings
        .list()
        .filter((row) => structureNodeIds.has(String(row.structure_node_id))),
      'structure_node_id',
    ),
    structureEdges: sortRows(repos.structure_edges.list({ project_id: projectId })),
    structureNodes,
  }
}

export function persistDeliverable(input: {
  content: string
  filename: string
  kind: string
  meta: Record<string, unknown>
  projectId: string
}) {
  const repos = getRepositories()
  const now = new Date().toISOString()
  const id = `DOC_${input.projectId}_${input.kind}`
  const existing = repos.deliverable_docs.get(id)
  return repos.deliverable_docs.upsert({
    id,
    project_id: input.projectId,
    kind: input.kind,
    filename: input.filename,
    content: input.content,
    meta: stableStringify(input.meta),
    generated_at: now,
    version: Number(existing?.version ?? 1),
  })
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(sortValue(value), null, 2)
}

export function rowBusinessId(row: RowData, projectId: string, prefix: string): string {
  const meta = parseJson(String(row.meta ?? row.fields ?? '{}'))
  if (typeof meta.businessId === 'string') {
    return meta.businessId
  }
  return String(row.id).replace(`${prefix}_${projectId}_`, '')
}

export function parseJson(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

function sortRows(rows: RowData[], field = 'id'): RowData[] {
  return [...rows].sort((left, right) => {
    const leftValue = String(left[field] ?? left.id ?? '')
    const rightValue = String(right[field] ?? right.id ?? '')
    return leftValue.localeCompare(rightValue)
  })
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortValue)
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, sortValue(nested)]),
    )
  }
  return value
}
