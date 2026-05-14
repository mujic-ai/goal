import type {
  ArchitectAutogenFromContractInput,
  ArchitectListGraphInput,
  ArchitectUpsertEdgeInput,
  ArchitectUpsertNodeInput,
} from '../../shared/types/architect'

export function listArchitectGraph(input: ArchitectListGraphInput) {
  return window.atlas.architect.listGraph(input)
}

export function upsertArchitectNode(input: ArchitectUpsertNodeInput) {
  return window.atlas.architect.upsertNode(input)
}

export function upsertArchitectEdge(input: ArchitectUpsertEdgeInput) {
  return window.atlas.architect.upsertEdge(input)
}

export function autogenArchitectFromContract(input: ArchitectAutogenFromContractInput) {
  return window.atlas.architect.autogenFromContract(input)
}
