import type { LLMProviderInfo, LLMRequest, LLMStreamEvent } from '../../shared/types/llm'
import type { LLMProvider } from './provider'

export class ClaudeCodeProvider implements LLMProvider {
  async info(): Promise<LLMProviderInfo> {
    return {
      id: 'claude-code',
      displayName: 'Claude Code',
      version: '',
      capabilities: [],
      available: false,
      reason: 'v2 provider stub',
    }
  }

  stream(_req: LLMRequest, _signal: AbortSignal): AsyncIterable<LLMStreamEvent> {
    void _req
    void _signal
    throw new Error('Claude Code provider is not implemented in v1')
  }

  async invoke(_req: LLMRequest, _signal: AbortSignal): Promise<LLMStreamEvent[]> {
    void _req
    void _signal
    throw new Error('Claude Code provider is not implemented in v1')
  }
}
