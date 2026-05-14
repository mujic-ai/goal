import type { HealthPingResponse } from './types/health'
import type {
  LLMCancelInput,
  LLMCancelResponse,
  LLMProviderInfo,
  LLMStreamChunkPayload,
  LLMStreamStartInput,
  LLMStreamStartResponse,
} from './types/llm'
import type { ApplyOpsInput, ApplyOpsResponse } from './types/lui'
import type { PromptRenderInput, PromptRenderOutput, PromptTemplateMeta } from './types/prompt'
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
  llm: {
    info: () => Promise<LLMProviderInfo[]>
    streamStart: (input: LLMStreamStartInput) => Promise<LLMStreamStartResponse>
    cancel: (input: LLMCancelInput) => Promise<LLMCancelResponse>
    onChunk: (requestId: string, listener: (payload: LLMStreamChunkPayload) => void) => () => void
  }
  ops: {
    apply: (input: ApplyOpsInput) => Promise<ApplyOpsResponse>
  }
  prompt: {
    list: () => Promise<PromptTemplateMeta[]>
    render: (input: PromptRenderInput) => Promise<PromptRenderOutput>
  }
  project: {
    list: () => Promise<ProjectRow[]>
    create: (input: ProjectCreateInput) => Promise<ProjectRow>
    open: (input: { id: string }) => Promise<ProjectRow | null>
  }
}
