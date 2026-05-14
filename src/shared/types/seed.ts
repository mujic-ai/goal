import type { ProjectRow } from './project'

export interface SeedResetReservationV2Output {
  project: ProjectRow
  seededAt: string
  counts: {
    acceptanceItems: number
    anchors: number
    brainstormEdges: number
    brainstormNodes: number
    deliverableDocs: number
    flowEdges: number
    pageNodes: number
    preflightResults: number
    requirements: number
    structureEdges: number
    structureNodes: number
  }
}
