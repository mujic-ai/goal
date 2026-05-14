import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc-channels'
import type { AtlasPreloadApi } from '../shared/preload-api'

const atlasApi: AtlasPreloadApi = {
  version: '0.1.0',
  health: {
    ping: () => ipcRenderer.invoke(IPC_CHANNELS.health.ping),
  },
}

contextBridge.exposeInMainWorld('atlas', atlasApi)
