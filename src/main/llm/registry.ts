import type { LLMProvider } from './provider'

const providers = new Map<string, LLMProvider>()
let activeProviderId = 'codex'

export function registerProvider(id: string, provider: LLMProvider): void {
  providers.set(id, provider)
}

export function getProvider(id: string): LLMProvider {
  const provider = providers.get(id)
  if (!provider) {
    throw new Error(`Unknown LLM provider: ${id}`)
  }
  return provider
}

export function getActiveProvider(): LLMProvider {
  return getProvider(activeProviderId)
}

export function setActiveProvider(id: string): void {
  if (!providers.has(id)) {
    throw new Error(`Unknown LLM provider: ${id}`)
  }
  activeProviderId = id
}

export async function listProviderInfo() {
  return Promise.all([...providers.values()].map((provider) => provider.info()))
}
