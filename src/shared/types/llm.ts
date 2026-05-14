export type LLMCapability = 'chat' | 'json-mode' | 'tool-call' | 'multi-turn'

export interface LLMProviderInfo {
  id: string
  displayName: string
  version: string
  path?: string
  capabilities: LLMCapability[]
  available: boolean
  reason?: string
}

export interface LLMContextChunk {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface LLMModelOptions {
  model?: string
  temperature?: number
  maxTokens?: number
}

export interface LLMRequestMetadata {
  projectId?: string
  stage?: string
  template?: string
  vars?: Record<string, unknown>
}

export interface LLMRequest {
  requestId: string
  systemPrompt?: string
  userPrompt: string
  context?: LLMContextChunk[]
  schema?: unknown
  modelOptions?: LLMModelOptions
  metadata?: LLMRequestMetadata
}

export type LLMStreamEvent =
  | { type: 'open'; provider: string }
  | { type: 'delta'; text: string }
  | { type: 'json-partial'; path: string; value: unknown }
  | { type: 'usage'; inputTokens?: number; outputTokens?: number }
  | { type: 'end'; full: string; parsed?: unknown }
  | { type: 'error'; code: string; message: string; cause?: unknown }
  | { type: 'cancelled' }

export interface LLMStreamStartInput {
  requestId?: string
  providerId?: string
  template?: string
  vars?: Record<string, unknown>
  systemPrompt?: string
  userPrompt?: string
  context?: LLMContextChunk[]
  schema?: unknown
  modelOptions?: LLMModelOptions
  metadata?: LLMRequestMetadata
}

export interface LLMStreamStartResponse {
  requestId: string
}

export interface LLMStreamChunkPayload {
  requestId: string
  event: LLMStreamEvent
}

export interface LLMCancelInput {
  requestId: string
}

export interface LLMCancelResponse {
  cancelled: boolean
}
