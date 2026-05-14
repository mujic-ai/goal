import type { GenerateGraphOutput, GraphDocumentV2 } from '../../shared/types/doc'
import { collectProjectSnapshot, persistDeliverable, stableStringify } from './snapshot'

export function generateGraphDocument(projectId: string): GenerateGraphOutput {
  const snapshot = collectProjectSnapshot(projectId)
  const graph: GraphDocumentV2 = {
    schema: 'v2',
    project: snapshot.project,
    requirements: snapshot.requirements,
    structure: {
      bindings: snapshot.structureBindings,
      edges: snapshot.structureEdges,
      nodes: snapshot.structureNodes,
    },
    storyboard: {
      bindings: snapshot.pageBindings,
      edges: snapshot.flowEdges,
      nodes: snapshot.pageNodes,
    },
  }
  const json = stableStringify(graph)
  const row = persistDeliverable({
    content: json,
    filename: 'graph-document.json',
    kind: 'graph',
    meta: {
      schema: 'v2',
      edges: snapshot.structureEdges.length + snapshot.flowEdges.length,
      nodes: snapshot.structureNodes.length + snapshot.pageNodes.length,
      requirements: snapshot.requirements.length,
    },
    projectId,
  })
  return { graph, json, row: row as unknown as GenerateGraphOutput['row'] }
}
