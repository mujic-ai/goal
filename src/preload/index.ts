import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc-channels'
import type { AtlasPreloadApi } from '../shared/preload-api'
import type { LLMStreamChunkPayload } from '../shared/types/llm'

const atlasApi: AtlasPreloadApi = {
  version: '0.1.0',
  data: {
    list: (input) => ipcRenderer.invoke(IPC_CHANNELS.data.list, input),
    get: (input) => ipcRenderer.invoke(IPC_CHANNELS.data.get, input),
    upsert: (input) => ipcRenderer.invoke(IPC_CHANNELS.data.upsert, input),
    softDelete: (input) => ipcRenderer.invoke(IPC_CHANNELS.data.softDelete, input),
    updateWithVersion: (input) => ipcRenderer.invoke(IPC_CHANNELS.data.updateWithVersion, input),
  },
  health: {
    ping: () => ipcRenderer.invoke(IPC_CHANNELS.health.ping),
  },
  frame: {
    load: (input) => ipcRenderer.invoke(IPC_CHANNELS.frame.load, input),
    saveBrief: (input) => ipcRenderer.invoke(IPC_CHANNELS.frame.saveBrief, input),
    extractAnchors: (input) => ipcRenderer.invoke(IPC_CHANNELS.frame.extractAnchors, input),
  },
  brainstorm: {
    listGraph: (input) => ipcRenderer.invoke(IPC_CHANNELS.brainstorm.listGraph, input),
    upsertNode: (input) => ipcRenderer.invoke(IPC_CHANNELS.brainstorm.upsertNode, input),
    upsertEdge: (input) => ipcRenderer.invoke(IPC_CHANNELS.brainstorm.upsertEdge, input),
    deleteNode: (input) => ipcRenderer.invoke(IPC_CHANNELS.brainstorm.deleteNode, input),
    deleteEdge: (input) => ipcRenderer.invoke(IPC_CHANNELS.brainstorm.deleteEdge, input),
    generateOutputs: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.brainstorm.generateOutputs, input),
  },
  architect: {
    listGraph: (input) => ipcRenderer.invoke(IPC_CHANNELS.architect.listGraph, input),
    upsertNode: (input) => ipcRenderer.invoke(IPC_CHANNELS.architect.upsertNode, input),
    upsertEdge: (input) => ipcRenderer.invoke(IPC_CHANNELS.architect.upsertEdge, input),
    autogenFromContract: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.architect.autogenFromContract, input),
  },
  storyboard: {
    listGraph: (input) => ipcRenderer.invoke(IPC_CHANNELS.storyboard.listGraph, input),
    upsertNode: (input) => ipcRenderer.invoke(IPC_CHANNELS.storyboard.upsertNode, input),
    upsertEdge: (input) => ipcRenderer.invoke(IPC_CHANNELS.storyboard.upsertEdge, input),
    selectPage: (input) => ipcRenderer.invoke(IPC_CHANNELS.storyboard.selectPage, input),
  },
  doc: {
    generateContract: (input) => ipcRenderer.invoke(IPC_CHANNELS.doc.generateContract, input),
    generateGraph: (input) => ipcRenderer.invoke(IPC_CHANNELS.doc.generateGraph, input),
    generateAcceptance: (input) => ipcRenderer.invoke(IPC_CHANNELS.doc.generateAcceptance, input),
  },
  export: {
    handoff: (input) => ipcRenderer.invoke(IPC_CHANNELS.export.handoff, input),
  },
  preflight: {
    run: (input) => ipcRenderer.invoke(IPC_CHANNELS.preflight.run, input),
    checkStage: (input) => ipcRenderer.invoke(IPC_CHANNELS.preflight.checkStage, input),
  },
  llm: {
    info: () => ipcRenderer.invoke(IPC_CHANNELS.llm.info),
    streamStart: (input) => ipcRenderer.invoke(IPC_CHANNELS.llm.streamStart, input),
    cancel: (input) => ipcRenderer.invoke(IPC_CHANNELS.llm.cancel, input),
    onChunk: (requestId, listener) => {
      const handler = (_event: Electron.IpcRendererEvent, payload: LLMStreamChunkPayload) => {
        if (payload.requestId === requestId) {
          listener(payload)
        }
      }
      ipcRenderer.on(IPC_CHANNELS.llm.streamChunk, handler)
      return () => ipcRenderer.removeListener(IPC_CHANNELS.llm.streamChunk, handler)
    },
  },
  ops: {
    apply: (input) => ipcRenderer.invoke(IPC_CHANNELS.ops.apply, input),
  },
  prompt: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.prompt.list),
    render: (input) => ipcRenderer.invoke(IPC_CHANNELS.prompt.render, input),
  },
  config: {
    get: (input) => ipcRenderer.invoke(IPC_CHANNELS.config.get, input),
    set: (input) => ipcRenderer.invoke(IPC_CHANNELS.config.set, input),
  },
  seed: {
    resetReservationV2: () => ipcRenderer.invoke(IPC_CHANNELS.seed.resetReservationV2),
  },
  project: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.project.list),
    create: (input) => ipcRenderer.invoke(IPC_CHANNELS.project.create, input),
    open: (input) => ipcRenderer.invoke(IPC_CHANNELS.project.open, input),
  },
  overview: {
    summary: (input) => ipcRenderer.invoke(IPC_CHANNELS.overview.summary, input),
  },
}

contextBridge.exposeInMainWorld('atlas', atlasApi)
