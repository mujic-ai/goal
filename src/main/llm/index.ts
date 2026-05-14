import { ClaudeCodeProvider } from './claude-code'
import { CodexProvider } from './codex'
import { registerProvider } from './registry'

export function initializeLlmProviders(): void {
  registerProvider('codex', new CodexProvider({ cwd: process.cwd() }))
  registerProvider('claude-code', new ClaudeCodeProvider())
}

export { getActiveProvider, getProvider, listProviderInfo, setActiveProvider } from './registry'
