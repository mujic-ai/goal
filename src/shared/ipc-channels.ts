export const IPC_CHANNELS = {
  health: {
    ping: 'health:ping',
  },
  data: {
    list: 'data:list',
    get: 'data:get',
    upsert: 'data:upsert',
    softDelete: 'data:soft-delete',
    updateWithVersion: 'data:update-with-version',
  },
  project: {
    list: 'project:list',
    create: 'project:create',
    open: 'project:open',
  },
  overview: {
    summary: 'overview:summary',
  },
  frame: {
    load: 'frame:load',
    saveBrief: 'frame:save-brief',
    extractAnchors: 'frame:extract-anchors',
  },
  brainstorm: {
    upsertNode: 'bs:upsert-node',
    upsertEdge: 'bs:upsert-edge',
    deleteNode: 'bs:delete-node',
    deleteEdge: 'bs:delete-edge',
    listGraph: 'bs:list-graph',
    generateOutputs: 'bs:generate-outputs',
  },
  decide: {
    lockRequirements: 'decide:lock-requirements',
  },
  architect: {
    listGraph: 'arch:list-graph',
    upsertNode: 'arch:upsert-node',
    upsertEdge: 'arch:upsert-edge',
    autogenFromContract: 'arch:autogen-from-contract',
  },
  storyboard: {
    listGraph: 'sb:list-graph',
    upsertNode: 'sb:upsert-node',
    upsertEdge: 'sb:upsert-edge',
    selectPage: 'sb:select-page',
  },
  doc: {
    generateContract: 'doc:generate-contract',
    generateGraph: 'doc:generate-graph',
    generateAcceptance: 'doc:generate-acceptance',
  },
  export: {
    handoff: 'export:handoff',
  },
  preflight: {
    run: 'preflight:run',
    checkStage: 'preflight:check-stage',
  },
  llm: {
    info: 'llm:info',
    streamStart: 'llm:stream-start',
    streamChunk: 'llm:stream-chunk',
    streamEnd: 'llm:stream-end',
    cancel: 'llm:cancel',
  },
  prompt: {
    list: 'prompt:list',
    render: 'prompt:render',
  },
  config: {
    get: 'config:get',
    set: 'config:set',
  },
  seed: {
    resetReservationV2: 'seed:reset-reservation-v2',
  },
  attach: {
    add: 'attach:add',
  },
  ops: {
    apply: 'ops:apply',
  },
} as const

export type IpcChannelGroup = keyof typeof IPC_CHANNELS
type ValueOf<T> = T[keyof T]
export type IpcChannelName = ValueOf<{
  [Group in keyof typeof IPC_CHANNELS]: ValueOf<(typeof IPC_CHANNELS)[Group]>
}>
