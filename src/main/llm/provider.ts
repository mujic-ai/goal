import type { LLMProviderInfo, LLMRequest, LLMStreamEvent } from '../../shared/types/llm'

export type { LLMProviderInfo, LLMRequest, LLMStreamEvent }

export interface LLMProvider {
  info(): Promise<LLMProviderInfo>
  stream(req: LLMRequest, signal: AbortSignal): AsyncIterable<LLMStreamEvent>
  invoke(req: LLMRequest, signal: AbortSignal): Promise<LLMStreamEvent[]>
}
