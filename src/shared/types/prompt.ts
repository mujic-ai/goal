export interface PromptTemplateMeta {
  id: string
  version: number
  description: string
  path: string
  inputs: string[]
}

export interface PromptRenderInput {
  template: string
  vars?: Record<string, unknown>
  stage?: string
}

export interface PromptRenderOutput {
  id: string
  version: number
  description: string
  systemPrompt: string
  userPrompt: string
  prompt: string
  vars: Record<string, unknown>
}
