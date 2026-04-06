import { ipcMain } from 'electron'
import { IPC_SETTINGS } from '../../shared'
import { getAppSettings, updateAppSettings } from '../app/settings/service'
import { setCorsAllowedOrigins } from '../electron/security/cors'

let registered = false

export const registerSettingsIpc = (): void => {
  if (registered) return
  registered = true

  ipcMain.handle(IPC_SETTINGS.getAppSettings, async () => getAppSettings())
  ipcMain.handle(IPC_SETTINGS.updateAppSettings, async (_, patch) => {
    const next = await updateAppSettings(patch)
    setCorsAllowedOrigins(next.corsAllowedOrigins)
    return next
  })
}