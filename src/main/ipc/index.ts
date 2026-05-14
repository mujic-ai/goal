import { registerArchitectHandlers } from './architect'
import { registerBrainstormHandlers } from './brainstorm'
import { registerDataHandlers } from './data'
import { registerFrameHandlers } from './frame'
import { registerHealthHandlers } from './health'
import { registerLlmHandlers } from './llm'
import { registerOpsHandlers } from './ops'
import { registerPromptHandlers } from './prompt'
import { registerProjectHandlers } from './project'

export function registerIpcHandlers(): void {
  registerHealthHandlers()
  registerDataHandlers()
  registerProjectHandlers()
  registerFrameHandlers()
  registerBrainstormHandlers()
  registerArchitectHandlers()
  registerLlmHandlers()
  registerPromptHandlers()
  registerOpsHandlers()
}
