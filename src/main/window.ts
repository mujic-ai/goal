import { join } from 'node:path'
import { BrowserWindow, shell } from 'electron'

const rendererUrl = process.env.ELECTRON_RENDERER_URL

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1200,
    minHeight: 760,
    backgroundColor: '#171820',
    show: false,
    title: 'Atlas Clarification Workbench',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  win.once('ready-to-show', () => {
    win.show()
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url).catch(() => undefined)
    return { action: 'deny' }
  })

  if (rendererUrl) {
    win.loadURL(rendererUrl).catch((error) => {
      console.error('[atlas] failed to load renderer url', error)
    })
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html')).catch((error) => {
      console.error('[atlas] failed to load renderer file', error)
    })
  }

  return win
}
