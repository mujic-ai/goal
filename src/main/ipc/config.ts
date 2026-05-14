import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type { ConfigEntryRow, ConfigGetInput, ConfigSetInput } from '../../shared/types/config'
import { getRepositories } from '../db/bootstrap'
import { registerIpcHandler } from './register'

const keySchema = z.object({
  key: z.string().min(1),
})

const setSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
})

export function getConfigEntry({ key }: ConfigGetInput): ConfigEntryRow | null {
  return getRepositories().config_entries.get(key) as unknown as ConfigEntryRow | null
}

export function setConfigEntry({ key, value }: ConfigSetInput): ConfigEntryRow {
  return getRepositories().config_entries.upsert({
    key,
    value,
    updated_at: new Date().toISOString(),
  }) as unknown as ConfigEntryRow
}

export function registerConfigHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.config.get, keySchema, getConfigEntry)
  registerIpcHandler(IPC_CHANNELS.config.set, setSchema, setConfigEntry)
}
