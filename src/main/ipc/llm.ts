import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type { LLMRequest, LLMStreamStartInput } from '../../shared/types/llm'
import { createId } from '../id'
import { getActiveProvider, getProvider, listProviderInfo } from '../llm'
import { renderPromptTemplate } from '../prompt'
import { registerIpcHandler } from './register'

const controllers = new Map<string, AbortController>()

const contextSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
})

const modelOptionsSchema = z.object({
  model: z.string().optional(),
  temperature: z.number().optional(),
  maxTokens: z.number().optional(),
})

const metadataSchema = z.object({
  projectId: z.string().optional(),
  stage: z.string().optional(),
  template: z.string().optional(),
  vars: z.record(z.unknown()).optional(),
})

const streamStartSchema = z.object({
  requestId: z.string().optional(),
  providerId: z.string().optional(),
  template: z.string().optional(),
  vars: z.record(z.unknown()).optional(),
  systemPrompt: z.string().optional(),
  userPrompt: z.string().optional(),
  context: z.array(contextSchema).optional(),
  schema: z.unknown().optional(),
  modelOptions: modelOptionsSchema.optional(),
  metadata: metadataSchema.optional(),
})

const cancelSchema = z.object({
  requestId: z.string().min(1),
})

export function registerLlmHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.llm.info, z.void(), () => listProviderInfo())

  registerIpcHandler(IPC_CHANNELS.llm.streamStart, streamStartSchema, (input, event) => {
    const request = toRequest(input)
    const provider = input.providerId ? getProvider(input.providerId) : getActiveProvider()
    const controller = new AbortController()
    controllers.set(request.requestId, controller)

    void (async () => {
      try {
        for await (const streamEvent of provider.stream(request, controller.signal)) {
          if (event.sender.isDestroyed()) {
            controller.abort()
            break
          }
          event.sender.send(IPC_CHANNELS.llm.streamChunk, {
            requestId: request.requestId,
            event: streamEvent,
          })
          if (
            streamEvent.type === 'end' ||
            streamEvent.type === 'error' ||
            streamEvent.type === 'cancelled'
          ) {
            break
          }
        }
      } catch (error) {
        if (!event.sender.isDestroyed()) {
          event.sender.send(IPC_CHANNELS.llm.streamChunk, {
            requestId: request.requestId,
            event: {
              type: 'error',
              code: 'LLM_STREAM_ERROR',
              message: error instanceof Error ? error.message : String(error),
            },
          })
        }
      } finally {
        controllers.delete(request.requestId)
      }
    })()

    return { requestId: request.requestId }
  })

  registerIpcHandler(IPC_CHANNELS.llm.cancel, cancelSchema, ({ requestId }) => {
    const controller = controllers.get(requestId)
    controller?.abort()
    return { cancelled: Boolean(controller) }
  })
}

function toRequest(input: LLMStreamStartInput): LLMRequest {
  const template = input.template ?? input.metadata?.template ?? '_test'
  const vars = input.vars ?? input.metadata?.vars ?? {}
  const rendered =
    input.userPrompt || template === '_test'
      ? null
      : renderPromptTemplate({
          template,
          vars,
          stage: input.metadata?.stage,
        })

  return {
    requestId: input.requestId ?? createId('L'),
    systemPrompt: input.systemPrompt ?? rendered?.systemPrompt,
    userPrompt: input.userPrompt ?? rendered?.userPrompt ?? fallbackPrompt(template, vars),
    context: input.context,
    schema: input.schema,
    modelOptions: input.modelOptions,
    metadata: {
      ...input.metadata,
      template,
      vars,
    },
  }
}

function fallbackPrompt(template: string, vars: Record<string, unknown>): string {
  return [
    `Run Atlas prompt template "${template}".`,
    'The prompt renderer is not attached for this request yet, so use the variables below as the user task.',
    JSON.stringify(vars, null, 2),
  ].join('\n\n')
}
