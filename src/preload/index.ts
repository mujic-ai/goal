import { contextBridge } from 'electron'

contextBridge.exposeInMainWorld('atlas', {
  version: '0.1.0',
})

