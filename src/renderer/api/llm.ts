import type {
  LLMCancelInput,
  LLMStreamChunkPayload,
  LLMStreamStartInput,
} from '../../shared/types/llm'

export function getLlmInfo() {
  return window.atlas.llm.info()
}

export function startLlmStream(input: LLMStreamStartInput) {
  return window.atlas.llm.streamStart(input)
}

export function cancelLlmStream(input: LLMCancelInput) {
  return window.atlas.llm.cancel(input)
}

export function onLlmChunk(requestId: string, listener: (payload: LLMStreamChunkPayload) => void) {
  return window.atlas.llm.onChunk(requestId, listener)
}
