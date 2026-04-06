import { ipcRenderer } from 'electron'
import { IPC_WINDOW } from '../../shared'

export const windowAPI = {
  minimize: () => ipcRenderer.send(IPC_WINDOW.minimize),
  maximize: () => ipcRenderer.send(IPC_WINDOW.maximize),
  close: () => ipcRenderer.send(IPC_WINDOW.close)
}