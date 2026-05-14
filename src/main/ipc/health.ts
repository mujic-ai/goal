import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type { HealthPingResponse } from '../../shared/types/health'
import { getMainDatabase } from '../db/bootstrap'
import { registerIpcHandler } from './register'

export function registerHealthHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.health.ping, z.void(), (): HealthPingResponse => {
    return {
      ok: true,
      app: 'atlas',
      time: new Date().toISOString(),
      databasePath: getMainDatabase().path,
    }
  })
}

