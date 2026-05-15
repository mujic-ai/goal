import type { HealthPingResponse } from './types/health'
import type {
  LLMCancelInput,
  LLMCancelResponse,
  LLMProviderInfo,
  LLMStreamChunkPayload,
  LLMStreamStartInput,
  LLMStreamStartResponse,
} from './types/llm'
import type {
  FrameExtractAnchorsInput,
  FrameExtractAnchorsOutput,
  FrameLoadInput,
  FrameLoadOutput,
  FrameSaveBriefInput,
  FrameSaveBriefOutput,
} from './types/frame'
import type {
  BrainstormDeleteEdgeInput,
  BrainstormDeleteNodeInput,
  BrainstormGraph,
  BrainstormGenerateOutputsInput,
  BrainstormGenerateOutputsOutput,
  BrainstormListGraphInput,
  BrainstormUpsertEdgeInput,
  BrainstormUpsertNodeInput,
} from './types/brainstorm'
import type {
  ArchitectAutogenFromContractInput,
  ArchitectGraph,
  ArchitectListGraphInput,
  ArchitectUpsertEdgeInput,
  ArchitectUpsertNodeInput,
} from './types/architect'
import type {
  StoryboardGraph,
  StoryboardListGraphInput,
  StoryboardSelectPageInput,
  StoryboardUpsertEdgeInput,
  StoryboardUpsertNodeInput,
} from './types/storyboard'
import type {
  GenerateAcceptanceOutput,
  GenerateContractOutput,
  GenerateDocInput,
  GenerateGraphOutput,
} from './types/doc'
import type { ExportHandoffInput, ExportHandoffOutput } from './types/export'
import type {
  PreflightReport,
  PreflightRunInput,
  PreflightStageCheckInput,
  PreflightStageCheckReport,
} from './types/preflight'
import type { OverviewSummary, OverviewSummaryInput } from './types/overview'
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
import type { ConfigEntryRow, ConfigGetInput, ConfigSetInput } from './types/config'
import type { SeedResetReservationV2Output } from './types/seed'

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
  frame: {
    load: (input: FrameLoadInput) => Promise<FrameLoadOutput>
    saveBrief: (input: FrameSaveBriefInput) => Promise<FrameSaveBriefOutput>
    extractAnchors: (input: FrameExtractAnchorsInput) => Promise<FrameExtractAnchorsOutput>
  }
  brainstorm: {
    listGraph: (input: BrainstormListGraphInput) => Promise<BrainstormGraph>
    upsertNode: (input: BrainstormUpsertNodeInput) => Promise<BrainstormGraph>
    upsertEdge: (input: BrainstormUpsertEdgeInput) => Promise<BrainstormGraph>
    deleteNode: (input: BrainstormDeleteNodeInput) => Promise<BrainstormGraph>
    deleteEdge: (input: BrainstormDeleteEdgeInput) => Promise<BrainstormGraph>
    generateOutputs: (
      input: BrainstormGenerateOutputsInput,
    ) => Promise<BrainstormGenerateOutputsOutput>
  }
  architect: {
    listGraph: (input: ArchitectListGraphInput) => Promise<ArchitectGraph>
    upsertNode: (input: ArchitectUpsertNodeInput) => Promise<ArchitectGraph>
    upsertEdge: (input: ArchitectUpsertEdgeInput) => Promise<ArchitectGraph>
    autogenFromContract: (input: ArchitectAutogenFromContractInput) => Promise<ArchitectGraph>
  }
  storyboard: {
    listGraph: (input: StoryboardListGraphInput) => Promise<StoryboardGraph>
    upsertNode: (input: StoryboardUpsertNodeInput) => Promise<StoryboardGraph>
    upsertEdge: (input: StoryboardUpsertEdgeInput) => Promise<StoryboardGraph>
    selectPage: (input: StoryboardSelectPageInput) => Promise<StoryboardGraph>
  }
  doc: {
    generateContract: (input: GenerateDocInput) => Promise<GenerateContractOutput>
    generateGraph: (input: GenerateDocInput) => Promise<GenerateGraphOutput>
    generateAcceptance: (input: GenerateDocInput) => Promise<GenerateAcceptanceOutput>
  }
  export: {
    handoff: (input: ExportHandoffInput) => Promise<ExportHandoffOutput>
  }
  preflight: {
    run: (input: PreflightRunInput) => Promise<PreflightReport>
    checkStage: (input: PreflightStageCheckInput) => Promise<PreflightStageCheckReport>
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
  config: {
    get: (input: ConfigGetInput) => Promise<ConfigEntryRow | null>
    set: (input: ConfigSetInput) => Promise<ConfigEntryRow>
  }
  seed: {
    resetReservationV2: () => Promise<SeedResetReservationV2Output>
  }
  project: {
    list: () => Promise<ProjectRow[]>
    create: (input: ProjectCreateInput) => Promise<ProjectRow>
    open: (input: { id: string }) => Promise<ProjectRow | null>
  }
  overview: {
    summary: (input: OverviewSummaryInput) => Promise<OverviewSummary>
  }
}
