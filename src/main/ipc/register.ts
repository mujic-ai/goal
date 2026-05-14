import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import type { z } from 'zod'
import type { IpcChannelName } from '../../shared/ipc-channels'

export type IpcHandler<TInput, TOutput> = (
  input: TInput,
  event: IpcMainInvokeEvent,
) => Promise<TOutput> | TOutput

export function registerIpcHandler<TSchema extends z.ZodTypeAny, TOutput>(
  channel: IpcChannelName,
  schema: TSchema,
  handler: IpcHandler<z.infer<TSchema>, TOutput>,
): void {
  ipcMain.handle(channel, async (event, rawInput: unknown) => {
    const input = schema.parse(rawInput)
    return handler(input, event)
  })
}

