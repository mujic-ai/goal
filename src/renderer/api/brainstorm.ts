import type {
  BrainstormGenerateOutputsInput,
  BrainstormListGraphInput,
  BrainstormUpsertEdgeInput,
  BrainstormUpsertNodeInput,
} from '../../shared/types/brainstorm'

export function listBrainstormGraph(input: BrainstormListGraphInput) {
  return window.atlas.brainstorm.listGraph(input)
}

export function upsertBrainstormNode(input: BrainstormUpsertNodeInput) {
  return window.atlas.brainstorm.upsertNode(input)
}

export function upsertBrainstormEdge(input: BrainstormUpsertEdgeInput) {
  return window.atlas.brainstorm.upsertEdge(input)
}

export function generateBrainstormOutputs(input: BrainstormGenerateOutputsInput) {
  return window.atlas.brainstorm.generateOutputs(input)
}
