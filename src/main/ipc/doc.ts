import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import {
  generateAcceptanceChecklist,
  generateGraphDocument,
  generateImplementationContract,
} from '../doc'
import { registerIpcHandler } from './register'

const inputSchema = z.object({
  projectId: z.string().min(1),
})

export function registerDocHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.doc.generateContract, inputSchema, ({ projectId }) =>
    generateImplementationContract(projectId),
  )
  registerIpcHandler(IPC_CHANNELS.doc.generateGraph, inputSchema, ({ projectId }) =>
    generateGraphDocument(projectId),
  )
  registerIpcHandler(IPC_CHANNELS.doc.generateAcceptance, inputSchema, ({ projectId }) =>
    generateAcceptanceChecklist(projectId),
  )
}
