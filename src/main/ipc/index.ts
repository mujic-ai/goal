import { registerDataHandlers } from './data'
import { registerHealthHandlers } from './health'
import { registerLlmHandlers } from './llm'
import { registerProjectHandlers } from './project'

export function registerIpcHandlers(): void {
  registerHealthHandlers()
  registerDataHandlers()
  registerProjectHandlers()
  registerLlmHandlers()
}
