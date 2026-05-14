import type { HealthPingResponse } from './types/health'
import type {
  DataGetInput,
  DataListInput,
  DataRow,
  DataSoftDeleteInput,
  DataUpdateWithVersionInput,
  DataUpsertInput,
} from './types/data'
import type { ProjectCreateInput, ProjectRow } from './types/project'

export interface AtlasPreloadApi {
  version: string
  data: {
    list: (input: DataListInput) => Promise<DataRow[]>
    get: (input: DataGetInput) => Promise<DataRow | null>
    upsert: (input: DataUpsertInput) => Promise<DataRow>
    softDelete: (input: DataSoftDeleteInput) => Promise<{ deleted: boolean }>
    updateWithVersion: (input: DataUpdateWithVersionInput) => Promise<DataRow>
  }
  health: {
    ping: () => Promise<HealthPingResponse>
  }
  project: {
    list: () => Promise<ProjectRow[]>
    create: (input: ProjectCreateInput) => Promise<ProjectRow>
    open: (input: { id: string }) => Promise<ProjectRow | null>
  }
}
