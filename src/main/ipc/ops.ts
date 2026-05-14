import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type { ApplyOpsInput, WriteOp } from '../../shared/types/lui'
import { getMainDatabase, getRepositories } from '../db/bootstrap'
import type { RowData, RowKey } from '../db/repos/base'
import { repositoryNameForTable } from '../db/repos'
import { registerIpcHandler } from './register'

const rowSchema = z.record(z.unknown())
const keySchema = z.union([z.string(), rowSchema])

const writeOpSchema = z.object({
  kind: z.string().min(1),
  table: z.string().min(1),
  data: rowSchema.optional(),
  key: keySchema.optional(),
  patch: rowSchema.optional(),
  previousVersion: z.number().int().nonnegative().optional(),
})

const applyOpsSchema = z.object({
  projectId: z.string().optional(),
  suggestionId: z.string().optional(),
  writeOps: z.array(writeOpSchema),
})

export function registerOpsHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.ops.apply, applyOpsSchema, (input: ApplyOpsInput) => {
    return applyWriteOps(input.writeOps)
  })
}

export function applyWriteOps(writeOps: WriteOp[]) {
  const transaction = getMainDatabase().sqlite.transaction((ops: WriteOp[]) =>
    ops.map((op) => applyWriteOp(op)),
  )
  const results = transaction(writeOps)
  return { applied: results.length, results }
}

function applyWriteOp(op: WriteOp): unknown {
  const repo = getRepositories()[repositoryNameForTable(op.table)]
  const action = op.kind.split('.').at(-1)

  if (action === 'upsert') {
    return repo.upsert(requireData(op))
  }

  if (action === 'update') {
    const key = requireKey(op)
    const patch = requirePatch(op)
    return typeof op.previousVersion === 'number'
      ? repo.updateWithVersion(key, patch, op.previousVersion)
      : repo.update(key, patch)
  }

  if (action === 'delete' || action === 'softDelete' || action === 'remove') {
    return { deleted: repo.softDelete(requireKey(op)) }
  }

  throw new Error(`Unsupported write op kind: ${op.kind}`)
}

function requireData(op: WriteOp): RowData {
  if (!op.data) {
    throw new Error(`${op.kind} requires data`)
  }
  return op.data
}

function requirePatch(op: WriteOp): RowData {
  const patch = op.patch ?? op.data
  if (!patch) {
    throw new Error(`${op.kind} requires patch or data`)
  }
  return patch
}

function requireKey(op: WriteOp): RowKey {
  const key = op.key ?? op.data?.id
  if (!key) {
    throw new Error(`${op.kind} requires key`)
  }
  return key as RowKey
}
