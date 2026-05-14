import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc-channels'
import type { AtlasPreloadApi } from '../shared/preload-api'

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
  project: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.project.list),
    create: (input) => ipcRenderer.invoke(IPC_CHANNELS.project.create, input),
    open: (input) => ipcRenderer.invoke(IPC_CHANNELS.project.open, input),
  },
}

contextBridge.exposeInMainWorld('atlas', atlasApi)
