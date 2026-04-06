import type { AppSettings } from '../../types'

export interface IpcSettingsContracts {
  getAppSettings: {
    req: []
    res: AppSettings
  }
  updateAppSettings: {
    req: [patch: Partial<AppSettings>]
    res: AppSettings
  }
}