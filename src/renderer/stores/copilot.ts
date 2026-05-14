import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ulid } from 'ulid'
import type { LuiOutput, LuiSuggestion } from '../../shared/types/lui'
import type { StageId } from '../../shared/types/stage'
import { applyOps } from '../api/ops'
import { cancelLlmStream, onLlmChunk, startLlmStream } from '../api/llm'

export interface CopilotMessage {
  id: string
  role: 'user' | 'ai'
  body: string
  stage: StageId
  suggestions?: LuiSuggestion[]
  streaming?: boolean
  error?: string
  cancelled?: boolean
  acceptedSuggestionIds?: string[]
  ignoredSuggestionIds?: string[]
}

export interface SelectionBadgeState {
  id: string
  title: string
  reqId?: string
}

export const useCopilotStore = defineStore('copilot', () => {
  const messages = ref<CopilotMessage[]>([])
  const activeStage = ref<StageId>('overview')
  const quickActions = ref<string[]>([])
  const contextLine = ref('')
  const selectionBadge = ref<SelectionBadgeState | null>(null)
  const streaming = ref<Record<string, boolean>>({})

  const visibleMessages = computed(() =>
    messages.value.filter((message) => message.stage === activeStage.value),
  )

  function boot(stage: StageId): void {
    activeStage.value = stage
    const config = COPILOT_STAGE_CONFIG[stage]
    contextLine.value = config.contextLine
    quickActions.value = config.quickActions
    if (!messages.value.some((message) => message.stage === stage && message.role === 'ai')) {
      messages.value.push({
        id: `${stage}-boot`,
        role: 'ai',
        body: config.bootMessage,
        stage,
      })
    }
  }

  async function ask(input: {
    body: string
    template?: string
    vars?: Record<string, unknown>
    stage?: StageId
  }): Promise<string> {
    const stage = input.stage ?? activeStage.value
    const requestId = ulid()
    messages.value.push({
      id: `${requestId}-user`,
      role: 'user',
      body: input.body,
      stage,
    })
    const aiMessage: CopilotMessage = {
      id: `${requestId}-ai`,
      role: 'ai',
      body: '',
      stage,
      suggestions: [],
      streaming: true,
    }
    messages.value.push(aiMessage)
    streaming.value[requestId] = true

    const unsubscribe = onLlmChunk(requestId, ({ event }) => {
      if (event.type === 'delta') {
        aiMessage.body += event.text
      } else if (event.type === 'json-partial') {
        mergePartial(aiMessage, event.value)
      } else if (event.type === 'end') {
        const parsed = event.parsed as LuiOutput | undefined
        if (parsed?.narration) {
          aiMessage.body = parsed.narration
        }
        if (parsed?.suggestions) {
          aiMessage.suggestions = parsed.suggestions
        }
        aiMessage.streaming = false
        streaming.value[requestId] = false
        unsubscribe()
      } else if (event.type === 'error') {
        aiMessage.error = event.message
        aiMessage.streaming = false
        streaming.value[requestId] = false
        unsubscribe()
      } else if (event.type === 'cancelled') {
        aiMessage.cancelled = true
        aiMessage.streaming = false
        streaming.value[requestId] = false
        unsubscribe()
      }
    })

    await startLlmStream({
      requestId,
      template: input.template ?? '_test',
      vars: input.vars ?? { userText: input.body },
      userPrompt: input.template ? undefined : input.body,
      metadata: { stage, template: input.template ?? '_test', vars: input.vars },
    })

    return requestId
  }

  async function cancel(requestId: string): Promise<void> {
    await cancelLlmStream({ requestId })
  }

  function addAiMessage(input: {
    id?: string
    stage?: StageId
    body: string
    suggestions?: LuiSuggestion[]
  }): void {
    const stage = input.stage ?? activeStage.value
    const id = input.id ?? ulid()
    if (messages.value.some((message) => message.id === id)) {
      return
    }
    messages.value.push({
      id,
      role: 'ai',
      body: input.body,
      stage,
      suggestions: input.suggestions ?? [],
    })
  }

  async function acceptSuggestion(messageId: string, suggestion: LuiSuggestion): Promise<void> {
    if (suggestion.writeOps?.length) {
      await applyOps({ suggestionId: suggestion.id, writeOps: suggestion.writeOps })
    }
    markSuggestion(messages.value, messageId, suggestion.id, 'acceptedSuggestionIds')
  }

  function ignoreSuggestion(messageId: string, suggestion: LuiSuggestion): void {
    markSuggestion(messages.value, messageId, suggestion.id, 'ignoredSuggestionIds')
  }

  function setSelection(selection: SelectionBadgeState | null): void {
    selectionBadge.value = selection
  }

  function setStageContext(nextContextLine: string, nextQuickActions: string[] = []): void {
    contextLine.value = nextContextLine
    quickActions.value = nextQuickActions
  }

  return {
    acceptSuggestion,
    activeStage,
    addAiMessage,
    ask,
    boot,
    cancel,
    contextLine,
    ignoreSuggestion,
    messages,
    quickActions,
    selectionBadge,
    setStageContext,
    setSelection,
    streaming,
    visibleMessages,
  }
})

function mergePartial(message: CopilotMessage, value: unknown): void {
  const output = value as Partial<LuiOutput>
  if (Array.isArray(output.suggestions)) {
    message.suggestions = output.suggestions as LuiSuggestion[]
  }
  if (typeof output.narration === 'string') {
    message.body = output.narration
  }
}

function markSuggestion(
  messages: CopilotMessage[],
  messageId: string,
  suggestionId: string,
  field: 'acceptedSuggestionIds' | 'ignoredSuggestionIds',
): void {
  const message = messages.find((item) => item.id === messageId)
  if (!message) {
    return
  }
  const ids = new Set(message[field] ?? [])
  ids.add(suggestionId)
  message[field] = [...ids]
}

const COPILOT_STAGE_CONFIG: Record<
  StageId,
  { contextLine: string; quickActions: string[]; bootMessage: string }
> = {
  overview: {
    contextLine: '在 **全景图** · 我看着所有阶段',
    quickActions: ['总结一下进度', '列出全部风险', '下一步该做什么'],
    bootMessage: '我会先看全局进度、阻断和终点，不急着替你改任何内容。',
  },
  frame: {
    contextLine: '在 **立目标** · 提炼案由与边界',
    quickActions: ['帮我润色', '还缺什么没说', '我从 PRD 粘贴'],
    bootMessage: '先把案由、对象和边界说清楚。没有那个必要提前拆小目标。',
  },
  brainstorm: {
    contextLine: '在 **归纳工作台** · 30 条关系 · 4 类输出',
    quickActions: ['建议聚类', '找弱结论', '打开结果'],
    bootMessage: '我会只处理已有材料之间的关系，强结论和弱结论分开看。',
  },
  decide: {
    contextLine: '**复核 02 输出** · 3 个需求候选',
    quickActions: [],
    bootMessage: '这里先复核，再锁定。看似顺手的合并也要有来源链。',
  },
  architect: {
    contextLine: '在 **画结构** · 8 节点 · 全部绑定需求合同',
    quickActions: ['从合同再生成', '查需求绑定', '列接口列表'],
    bootMessage: '我会把结构节点都压回需求合同，不让接口凭空出现。',
  },
  storyboard: {
    contextLine: '当前上下文：**P2 · 取消规则页 · REQ-1**。',
    quickActions: ['画选中页 UI', '补异常分支', '生成页面文案'],
    bootMessage: '页面不是孤立的。选中上下文后，我会带着需求和接口约束一起看。',
  },
  handoff: {
    contextLine: '在 **交付** · 3 docs · 追溯校验已通过',
    quickActions: ['重生成合同', '复制 Prompt', '下载包'],
    bootMessage: '交付前先过 preflight。没过的内容，不该被包装成完成。',
  },
}
