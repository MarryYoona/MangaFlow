import { app, BrowserWindow, shell, type WebContents } from 'electron'
import { join } from 'path'
import icon from '../../../resources/icon.png?asset'

let translationWorkbenchWindow: BrowserWindow | null = null

const applyWindowGuards = (win: BrowserWindow) => {
  win.webContents.setZoomFactor(1)

  win.webContents.on('did-finish-load', () => {
    win.webContents.setZoomFactor(1)
  })

  win.webContents.on('before-input-event', (event, input) => {
    const ctrlOrCmd = input.control || input.meta
    if (!ctrlOrCmd) return

    if (input.type === 'mouseWheel') {
      event.preventDefault()
      return
    }

    if (['-', '=', '0', '+'].includes(input.key)) {
      event.preventDefault()
    }
  })

  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })
}

const loadWorkbenchRenderer = async (win: BrowserWindow): Promise<void> => {
  const devUrl =
    process.env.VITE_DEV_SERVER_URL ||
    process.env.ELECTRON_RENDERER_URL ||
    process.env.RENDERER_URL

  if (devUrl) {
    await win.loadURL(`${devUrl}#/translation-workbench`)
    return
  }

  await win.loadFile(join(app.getAppPath(), 'dist/index.html'), {
    hash: '/translation-workbench'
  })
}

export const openTranslationWorkbenchWindow = async (
  parentWindow: BrowserWindow | null
): Promise<BrowserWindow> => {
  if (translationWorkbenchWindow && !translationWorkbenchWindow.isDestroyed()) {
    translationWorkbenchWindow.focus()
    return translationWorkbenchWindow
  }

  const parentBounds = parentWindow?.getBounds()
  const width = Math.max(620, Math.round((parentBounds?.width ?? 1280) * 0.8))
  const height = Math.max(540, Math.round((parentBounds?.height ?? 850) * 0.8))

  const win = new BrowserWindow({
    width,
    height,
    x: parentBounds
      ? Math.round(parentBounds.x + (parentBounds.width - width) / 2)
      : undefined,
    y: parentBounds
      ? Math.round(parentBounds.y + (parentBounds.height - height) / 2)
      : undefined,
    show: false,
    frame: false,
    backgroundColor: '#101014',
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    minimizable: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      webviewTag: false
    }
  })

  translationWorkbenchWindow = win

  applyWindowGuards(win)

  win.on('ready-to-show', () => {
    win.show()
  })

  win.on('closed', () => {
    if (translationWorkbenchWindow === win) {
      translationWorkbenchWindow = null
    }
  })

  await loadWorkbenchRenderer(win)
  return win
}

export const closeTranslationWorkbenchWindow = (): boolean => {
  if (!translationWorkbenchWindow || translationWorkbenchWindow.isDestroyed()) {
    return false
  }

  translationWorkbenchWindow.destroy()
  translationWorkbenchWindow = null
  return true
}

export const closeWindowByWebContents = (webContents: WebContents): boolean => {
  const win = BrowserWindow.fromWebContents(webContents)

  if (!win || win.isDestroyed()) {
    return false
  }

  win.destroy()

  if (translationWorkbenchWindow === win) {
    translationWorkbenchWindow = null
  }

  return true
}