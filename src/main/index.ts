import { app, BrowserWindow } from 'electron'
import { createMainWindow } from './windows/mainWindow'
import { registerIpc, setMainWindow } from './ipc'
import {
  registerSafeFileProtocolHandler,
  registerSafeFileScheme
} from './electron/protocols/safeFile'
import { installCsp } from './electron/security/csp'
import { installCorsHeaderPatch, setCorsAllowedOrigins } from './electron/security/cors'
import { loadConfig } from './infra/runtime/appConfigStore'

registerSafeFileScheme()

const loadRenderer = async (win: BrowserWindow): Promise<void> => {
  const devUrl =
    process.env.VITE_DEV_SERVER_URL ||
    process.env.ELECTRON_RENDERER_URL ||
    process.env.RENDERER_URL

  if (devUrl) {
    await win.loadURL(devUrl)
    return
  }

  await win.loadFile('dist/index.html')
}

const createAndLoadMainWindow = async (): Promise<BrowserWindow> => {
  const win = createMainWindow()
  setMainWindow(win)

  win.on('closed', () => {
    if (BrowserWindow.getAllWindows().length === 0) setMainWindow(null)
  })

  await loadRenderer(win)
  return win
}

const bootstrap = async (): Promise<void> => {
  registerSafeFileProtocolHandler()
  installCsp()

  const conf = await loadConfig()
  setCorsAllowedOrigins(conf.settings.corsAllowedOrigins)
  installCorsHeaderPatch()

  registerIpc()

  await createAndLoadMainWindow()

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createAndLoadMainWindow()
    }
  })
}

app.whenReady().then(() => {
  bootstrap().catch(() => {})
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})