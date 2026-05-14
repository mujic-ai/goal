import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { listPromptTemplates, renderPromptTemplate } from '../prompt'
import { registerIpcHandler } from './register'

const renderPromptSchema = z.object({
  template: z.string().min(1),
  vars: z.record(z.unknown()).optional(),
  stage: z.string().optional(),
})

export function registerPromptHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.prompt.list, z.void(), () => listPromptTemplates())
  registerIpcHandler(IPC_CHANNELS.prompt.render, renderPromptSchema, (input) =>
    renderPromptTemplate(input),
  )
}
