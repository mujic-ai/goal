import { app, BrowserWindow } from 'electron'
import { closeMainDatabase, getRepositories, initializeMainDatabase } from './db/bootstrap'
import { registerIpcHandlers } from './ipc'
import { initializeLlmProviders } from './llm'
import { ensureReservationV2Seed } from './seed/reservation-v2'
import { createMainWindow, showMainWindow } from './window'

app.setName('Atlas Clarification Workbench')

app.whenReady().then(() => {
  const database = initializeMainDatabase(app.getPath('userData'))
  ensureReservationV2Seed(database.sqlite, getRepositories())
  initializeLlmProviders()
  registerIpcHandlers()
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
      return
    }
    showMainWindow()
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
