import { BrowserWindow, ipcMain } from 'electron'
import { IPC_WINDOW } from '../../shared'
import { getMainWindow } from './mainWindowRef'

let registered = false

const resolveSenderWindow = (sender: Electron.WebContents): BrowserWindow | null => {
  return BrowserWindow.fromWebContents(sender) ?? getMainWindow()
}

export const registerWindowIpc = (): void => {
  if (registered) return
  registered = true

  ipcMain.on(IPC_WINDOW.minimize, (event) => {
    const win = resolveSenderWindow(event.sender)
    if (!win) return
    win.minimize()
  })

  ipcMain.on(IPC_WINDOW.maximize, (event) => {
    const win = resolveSenderWindow(event.sender)
    if (!win) return
    return
  })

  ipcMain.on(IPC_WINDOW.close, (event) => {
    const win = resolveSenderWindow(event.sender)
    if (!win) return
    win.close()
  })
}