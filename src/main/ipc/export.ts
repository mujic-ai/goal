import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { exportHandoffZip } from '../export/handoff'
import { registerIpcHandler } from './register'

const exportSchema = z.object({
  projectId: z.string().min(1),
})

export function registerExportHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.export.handoff, exportSchema, ({ projectId }) =>
    exportHandoffZip(projectId),
  )
}
