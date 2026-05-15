import { join } from 'node:path'
import { app, BrowserWindow, shell } from 'electron'

const rendererUrl = process.env.ELECTRON_RENDERER_URL
let mainWindow: BrowserWindow | null = null

export function createMainWindow(): BrowserWindow {
  if (mainWindow && !mainWindow.isDestroyed()) {
    showMainWindow(mainWindow)
    return mainWindow
  }

  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1200,
    minHeight: 760,
    backgroundColor: '#171820',
    show: true,
    center: true,
    title: 'Atlas Clarification Workbench',
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow = win

  win.once('ready-to-show', () => showMainWindow(win))
  win.webContents.once('did-finish-load', () => showMainWindow(win))
  win.on('closed', () => {
    if (mainWindow === win) {
      mainWindow = null
    }
  })

  const fallbackTimer = setTimeout(() => showMainWindow(win), 2000)
  fallbackTimer.unref()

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

export function showMainWindow(win = mainWindow): void {
  if (!win || win.isDestroyed()) {
    return
  }

  app.focus({ steal: true })
  if (win.isMinimized()) {
    win.restore()
  }
  if (!win.isVisible() || !win.isFocused()) {
    win.center()
  }
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  win.setAlwaysOnTop(true, 'floating')
  win.show()
  win.moveTop()
  win.focus()

  const releaseTimer = setTimeout(() => {
    if (win.isDestroyed()) {
      return
    }
    win.setAlwaysOnTop(false)
    win.setVisibleOnAllWorkspaces(false)
  }, 800)
  releaseTimer.unref()
}
