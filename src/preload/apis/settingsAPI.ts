import { ipcRenderer } from 'electron'
import type { IpcSettingsContracts } from '../../shared'
import { IPC_SETTINGS } from '../../shared'

export const settingsAPI = {
  getAppSettings: () =>
    ipcRenderer.invoke(IPC_SETTINGS.getAppSettings) as Promise<IpcSettingsContracts['getAppSettings']['res']>,
  updateAppSettings: (...args: IpcSettingsContracts['updateAppSettings']['req']) =>
    ipcRenderer.invoke(
      IPC_SETTINGS.updateAppSettings,
      ...args
    ) as Promise<IpcSettingsContracts['updateAppSettings']['res']>
}