import { ipcMain } from 'electron'
import { IPC_SCRIPT } from '../../shared'
import { importScript, listScripts, removeScript, toggleScriptEnabled } from '../app/scripts/service'

let registered = false

export const registerScriptIpc = (): void => {
  if (registered) return
  registered = true

  ipcMain.handle(IPC_SCRIPT.list, async () => listScripts())
  ipcMain.handle(IPC_SCRIPT.import, async (_, filePath: string) => importScript(filePath))
  ipcMain.handle(IPC_SCRIPT.remove, async (_, scriptId: string) => removeScript(scriptId))
  ipcMain.handle(IPC_SCRIPT.toggleEnabled, async (_, scriptId: string, enabled: boolean) =>
    toggleScriptEnabled(scriptId, enabled)
  )
}