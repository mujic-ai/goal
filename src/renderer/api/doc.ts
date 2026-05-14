import type { GenerateDocInput } from '../../shared/types/doc'

export function generateContractDoc(input: GenerateDocInput) {
  return window.atlas.doc.generateContract(input)
}

export function generateGraphDoc(input: GenerateDocInput) {
  return window.atlas.doc.generateGraph(input)
}

export function generateAcceptanceDoc(input: GenerateDocInput) {
  return window.atlas.doc.generateAcceptance(input)
}
