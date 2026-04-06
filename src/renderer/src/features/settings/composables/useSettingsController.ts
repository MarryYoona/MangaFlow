import { nextTick, ref } from 'vue'
import type { AppSettings } from '../../../../../shared/types'
import { useLibraryExplorerStore } from '../../library/store/store'
import type { ScriptMeta } from '../models'
import { settingsService } from '../services/service'

interface UseSettingsControllerOptions {
  getScriptsBodyEl: () => HTMLElement | null
  onAfterScriptsChanged?: () => void
}

export const useSettingsController = (options: UseSettingsControllerOptions) => {
  const libraryStore = useLibraryExplorerStore()

  const libraryPath = ref('')
  const scripts = ref<ScriptMeta[]>([])
  const corsOrigins = ref<string[]>([])
  const newOrigin = ref('')

  const loadSettings = async () => {
    const s = await settingsService.getAppSettings()
    libraryPath.value = s.libraryPath ?? ''
    corsOrigins.value = s.corsAllowedOrigins ?? []
  }

  const saveSettingsPatch = async (patch: Partial<AppSettings>) => {
    await settingsService.updateAppSettings(patch)
  }

  const persistCorsOrigins = async () => {
    const validOrigins = corsOrigins.value.map((s) => s.trim()).filter(Boolean)
    await saveSettingsPatch({ corsAllowedOrigins: validOrigins })
  }

  const clearLibraryPath = async () => {
    await saveSettingsPatch({ libraryPath: null })
    libraryPath.value = ''
    await libraryStore.reloadFromSettings()
  }

  const pickLibraryPath = async () => {
    const path = await settingsService.selectDirectory()
    if (!path) return
    libraryPath.value = path
    await saveSettingsPatch({ libraryPath: path })
    await libraryStore.reloadFromSettings()
  }

  const addOrigin = async () => {
    const originLine = newOrigin.value.trim()
    if (!originLine) return
    if (!corsOrigins.value.includes(originLine)) {
      corsOrigins.value.unshift(originLine)
      await persistCorsOrigins()
    }
    newOrigin.value = ''
  }

  const removeOrigin = async (index: number) => {
    corsOrigins.value.splice(index, 1)
    await persistCorsOrigins()
  }

  const refreshScripts = async (opts?: { resetScroll?: boolean }) => {
    const prevScrollTop = options.getScriptsBodyEl()?.scrollTop ?? 0
    scripts.value = await settingsService.listScripts()
    await nextTick()
    options.onAfterScriptsChanged?.()
    options.getScriptsBodyEl()?.scrollTo({ top: opts?.resetScroll ? 0 : prevScrollTop })
  }

  const importScript = async () => {
    const filePath = await settingsService.selectScriptFiles()
    const filePaths = Array.isArray(filePath) ? filePath : filePath ? [filePath] : []
    if (filePaths.length === 0) return
    for (const path of filePaths) await settingsService.importScript(path)
    await refreshScripts()
  }

  const removeScript = async (id: string) => {
    await settingsService.removeScript(id)
    await refreshScripts()
  }

  const toggleEnabled = async (id: string, enabled: boolean) => {
    await settingsService.toggleScriptEnabled(id, enabled)
    await refreshScripts()
  }

  return {
    libraryPath,
    scripts,
    corsOrigins,
    newOrigin,
    loadSettings,
    clearLibraryPath,
    pickLibraryPath,
    addOrigin,
    removeOrigin,
    refreshScripts,
    importScript,
    removeScript,
    toggleEnabled
  }
}