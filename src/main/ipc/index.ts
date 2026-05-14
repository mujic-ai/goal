import { registerArchitectHandlers } from './architect'
import { registerBrainstormHandlers } from './brainstorm'
import { registerConfigHandlers } from './config'
import { registerDataHandlers } from './data'
import { registerDocHandlers } from './doc'
import { registerExportHandlers } from './export'
import { registerFrameHandlers } from './frame'
import { registerHealthHandlers } from './health'
import { registerLlmHandlers } from './llm'
import { registerOpsHandlers } from './ops'
import { registerOverviewHandlers } from './overview'
import { registerPreflightHandlers } from './preflight'
import { registerPromptHandlers } from './prompt'
import { registerProjectHandlers } from './project'
import { registerSeedHandlers } from './seed'
import { registerStoryboardHandlers } from './storyboard'

export function registerIpcHandlers(): void {
  registerHealthHandlers()
  registerDataHandlers()
  registerProjectHandlers()
  registerConfigHandlers()
  registerSeedHandlers()
  registerOverviewHandlers()
  registerFrameHandlers()
  registerBrainstormHandlers()
  registerArchitectHandlers()
  registerStoryboardHandlers()
  registerDocHandlers()
  registerExportHandlers()
  registerPreflightHandlers()
  registerLlmHandlers()
  registerPromptHandlers()
  registerOpsHandlers()
}
