import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { getOverviewSummary } from '../overview'
import { registerIpcHandler } from './register'

const summarySchema = z.object({
  projectId: z.string().min(1),
})

export function registerOverviewHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.overview.summary, summarySchema, ({ projectId }) =>
    getOverviewSummary(projectId),
  )
}
