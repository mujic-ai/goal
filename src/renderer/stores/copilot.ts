import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { LuiSuggestion } from '../../shared/types/lui'
import type { StageId } from '../../shared/types/stage'

export interface CopilotMessage {
  id: string
  role: 'user' | 'ai'
  body: string
  stage: StageId
  suggestion?: LuiSuggestion | null
  streaming?: boolean
  error?: string
}

export interface SelectionBadgeState {
  id: string
  title: string
  reqId?: string
}

export const useCopilotStore = defineStore('copilot', () => {
  const messages = ref<CopilotMessage[]>([])
  const quickActions = ref<string[]>([])
  const contextLine = ref('')
  const selectionBadge = ref<SelectionBadgeState | null>(null)

  function boot(stage: StageId, nextContextLine: string, nextQuickActions: string[] = []): void {
    contextLine.value = nextContextLine
    quickActions.value = nextQuickActions
    if (!messages.value.some((message) => message.stage === stage && message.role === 'ai')) {
      messages.value.push({
        id: `${stage}-boot`,
        role: 'ai',
        body: 'Atlas 已就绪。',
        stage,
      })
    }
  }

  function setSelection(selection: SelectionBadgeState | null): void {
    selectionBadge.value = selection
  }

  return {
    boot,
    contextLine,
    messages,
    quickActions,
    selectionBadge,
    setSelection,
  }
})
