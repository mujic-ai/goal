import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { checkStage, runPreflight } from '../preflight'
import { registerIpcHandler } from './register'

const runSchema = z.object({
  projectId: z.string().min(1),
})

const checkStageSchema = z.object({
  projectId: z.string().min(1),
  stageId: z.string().min(1),
})

export function registerPreflightHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.preflight.run, runSchema, ({ projectId }) =>
    runPreflight(projectId),
  )
  registerIpcHandler(
    IPC_CHANNELS.preflight.checkStage,
    checkStageSchema,
    ({ projectId, stageId }) => checkStage(projectId, stageId),
  )
}
