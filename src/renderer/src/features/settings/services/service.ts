import type { AppSettings } from '../../../../../shared/types'
import type { ScriptMeta } from '../models'

export const settingsService = {
  getAppSettings: () => window.settingsAPI.getAppSettings() as Promise<AppSettings>,
  updateAppSettings: (patch: Partial<AppSettings>) =>
    window.settingsAPI.updateAppSettings(patch) as Promise<AppSettings>,

  selectDirectory: () => window.fileAPI.selectDirectory(),
  selectScriptFiles: () =>
    window.fileAPI.selectFile({
      title: '选择脚本文件',
      filters: [{ name: 'JavaScript', extensions: ['js', 'mjs', 'cjs'] }],
      multiSelections: true
    }),

  listScripts: () => window.scriptAPI.list() as Promise<ScriptMeta[]>,
  importScript: (path: string) => window.scriptAPI.importScript(path),
  removeScript: (id: string) => window.scriptAPI.remove(id),
  toggleScriptEnabled: (id: string, enabled: boolean) =>
    window.scriptAPI.toggleEnabled(id, enabled)
}