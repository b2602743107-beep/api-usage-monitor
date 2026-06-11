import { app, BrowserWindow, shell } from 'electron'
import { join } from 'path'
import { closeDatabase, initDatabase } from './database'
import { registerIpcHandlers } from './ipc'
import { setMainWindow, setPollCallbacks, setPollErrorCallback, startPolling, stopPolling } from './poller'
import type { DashboardData, ThresholdAlert } from '../../src/types/api'

// ---- Global EPIPE protection: silently swallow broken pipe errors ----
process.stdout.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EPIPE') return
  throw err
})
process.stderr.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EPIPE') return
  throw err
})

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#0a0e17',
    title: 'API Usage Monitor',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // Only open DevTools in development
  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools()
  }

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  setMainWindow(mainWindow)

  setPollCallbacks(
    (alert: ThresholdAlert) => {
      if (mainWindow?.isDestroyed()) return
      mainWindow?.webContents.send('threshold-alert', alert)
    },
    (data: DashboardData[]) => {
      if (mainWindow?.isDestroyed()) return
      mainWindow?.webContents.send('usage-updated', data)
    }
  )
  setPollErrorCallback((apiName: string, errMsg: string) => {
    if (mainWindow?.isDestroyed()) return
    mainWindow?.webContents.send('poll-error', { apiName, message: errMsg })
  })
}

app.whenReady().then(async () => {
  app.setAppUserModelId('com.apiusage.monitor')

  try {
    await initDatabase()
    registerIpcHandlers()
    createWindow()
    startPolling()
  } catch (err) {
    console.error('FATAL: App initialization failed:', String(err))
    app.quit()
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  stopPolling()
  closeDatabase()
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  stopPolling()
  closeDatabase()
})