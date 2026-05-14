import { z } from 'zod'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type { ProjectCreateInput, ProjectRow } from '../../shared/types/project'
import { getRepositories } from '../db/bootstrap'
import { createId } from '../id'
import { registerIpcHandler } from './register'

const createProjectSchema = z.object({
  name: z.string().min(1),
  goal: z.string().optional().nullable(),
})

const openProjectSchema = z.object({
  id: z.string().min(1),
})

export function registerProjectHandlers(): void {
  registerIpcHandler(IPC_CHANNELS.project.list, z.void(), () => {
    return getRepositories().projects.list() as unknown as ProjectRow[]
  })

  registerIpcHandler(
    IPC_CHANNELS.project.create,
    createProjectSchema,
    (input: ProjectCreateInput) => {
      const now = new Date().toISOString()
      const project = getRepositories().projects.upsert({
        id: createId('P'),
        name: input.name,
        goal: input.goal ?? null,
        current_stage: 'frame',
        is_seed: 0,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      })
      return project as unknown as ProjectRow
    },
  )

  registerIpcHandler(IPC_CHANNELS.project.open, openProjectSchema, ({ id }) => {
    return getRepositories().projects.get(id) as unknown as ProjectRow | null
  })
}
