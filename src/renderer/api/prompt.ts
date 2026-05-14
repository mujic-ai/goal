import type { PromptRenderInput } from '../../shared/types/prompt'

export function listPromptTemplates() {
  return window.atlas.prompt.list()
}

export function renderPrompt(input: PromptRenderInput) {
  return window.atlas.prompt.render(input)
}
