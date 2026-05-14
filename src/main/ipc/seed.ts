import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { getMainDatabase, getRepositories } from '../db/bootstrap'
import { resetReservationV2Seed } from '../seed/reservation-v2'
import { registerIpcHandler } from './register'

export function registerSeedHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.seed.resetReservationV2, z.void(), () =>
    resetReservationV2Seed(getMainDatabase().sqlite, getRepositories()),
  )
}
