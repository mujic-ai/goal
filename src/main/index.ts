import { app, BrowserWindow } from 'electron'
import { closeMainDatabase, initializeMainDatabase } from './db/bootstrap'
import { registerIpcHandlers } from './ipc'
import { createMainWindow } from './window'

app.setName('Atlas Clarification Workbench')

app.whenReady().then(() => {
  initializeMainDatabase(app.getPath('userData'))
  registerIpcHandlers()
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('before-quit', () => {
  closeMainDatabase().catch((error) => {
    console.error('[atlas] failed to close database', error)
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
