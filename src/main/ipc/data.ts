import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import { getRepositories } from '../db/bootstrap'
import type { RowData, RowKey } from '../db/repos/base'
import { isRepositoryName } from '../db/repos'
import { registerIpcHandler } from './register'

const repoNameSchema = z.string().refine(isRepositoryName, 'Unknown repository')
const rowSchema = z.record(z.unknown())
const keySchema = z.union([z.string(), z.record(z.unknown())])

export function registerDataHandlers(): void {
  registerIpcHandler(
    IPC_CHANNELS.data.list,
    z.object({ repo: repoNameSchema, filters: rowSchema.optional() }),
    ({ repo, filters }) => getRepositories()[repo].list((filters ?? {}) as RowData),
  )

  registerIpcHandler(
    IPC_CHANNELS.data.get,
    z.object({ repo: repoNameSchema, key: keySchema }),
    ({ repo, key }) => getRepositories()[repo].get(key as RowKey),
  )

  registerIpcHandler(
    IPC_CHANNELS.data.upsert,
    z.object({ repo: repoNameSchema, row: rowSchema }),
    ({ repo, row }) => getRepositories()[repo].upsert(row as RowData),
  )

  registerIpcHandler(
    IPC_CHANNELS.data.softDelete,
    z.object({ repo: repoNameSchema, key: keySchema }),
    ({ repo, key }) => ({ deleted: getRepositories()[repo].softDelete(key as RowKey) }),
  )

  registerIpcHandler(
    IPC_CHANNELS.data.updateWithVersion,
    z.object({
      repo: repoNameSchema,
      key: keySchema,
      patch: rowSchema,
      previousVersion: z.number().int().nonnegative(),
    }),
    ({ repo, key, patch, previousVersion }) =>
      getRepositories()[repo].updateWithVersion(key as RowKey, patch as RowData, previousVersion),
  )
}
