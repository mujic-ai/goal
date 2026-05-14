import { registerDataHandlers } from './data'
import { registerHealthHandlers } from './health'
import { registerLlmHandlers } from './llm'
import { registerOpsHandlers } from './ops'
import { registerPromptHandlers } from './prompt'
import { registerProjectHandlers } from './project'

export function registerIpcHandlers(): void {
  registerHealthHandlers()
  registerDataHandlers()
  registerProjectHandlers()
  registerLlmHandlers()
  registerPromptHandlers()
  registerOpsHandlers()
}
