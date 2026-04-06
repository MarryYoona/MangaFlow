import { BrowserWindow, shell } from 'electron'
import { join } from 'path'
import icon from '../../../resources/icon.png?asset'

export function createMainWindow(): BrowserWindow {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    show: false,
    frame: false,
    backgroundColor: '#101014',
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      webviewTag: true
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow.show())

  mainWindow.webContents.setZoomFactor(1)
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.setZoomFactor(1)
  })

  mainWindow.webContents.on('before-input-event', (event, input) => {
    const ctrlOrCmd = input.control || input.meta
    if (!ctrlOrCmd) return

    if (input.type === 'mouseWheel') {
      event.preventDefault()
      return
    }

    const k = input.key
    if (k === '-' || k === '=' || k === '0' || k === '+' ) {
      event.preventDefault()
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  return mainWindow
}