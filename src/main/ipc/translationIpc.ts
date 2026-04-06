import { BrowserWindow, ipcMain } from 'electron'
import { IPC_TRANSLATION } from '../../shared'
import {
  clearTranslationCache,
  getTranslationCacheStats,
  getTranslationSettings,
  listTranslationProviderHealth,
  openTranslationWorkbench,
  closeTranslationWorkbenchBySender,
  testTranslationProvider,
  translatePageWithActiveProviders,
  updateTranslationSettings
} from '../app/translation/service'

let registered = false

export const registerTranslationIpc = (): void => {
  if (registered) return
  registered = true

  ipcMain.handle(IPC_TRANSLATION.openWorkbench, async (event) => {
    const parent = BrowserWindow.fromWebContents(event.sender)
    return openTranslationWorkbench(parent)
  })

  ipcMain.handle(IPC_TRANSLATION.closeWorkbench, async (event) =>
    closeTranslationWorkbenchBySender(event.sender)
  )
  ipcMain.handle(IPC_TRANSLATION.getSettings, async () => getTranslationSettings())
  ipcMain.handle(IPC_TRANSLATION.updateSettings, async (_, patch) => updateTranslationSettings(patch))
  ipcMain.handle(IPC_TRANSLATION.listProviderHealth, async () => listTranslationProviderHealth())
  ipcMain.handle(IPC_TRANSLATION.getCacheStats, async () => getTranslationCacheStats())
  ipcMain.handle(IPC_TRANSLATION.clearCache, async (_, target) => clearTranslationCache(target))
  ipcMain.handle(IPC_TRANSLATION.testProvider, async (_, kind, providerId) =>
    testTranslationProvider(kind, providerId)
  )
  ipcMain.handle(IPC_TRANSLATION.translatePage, async (_, payload) =>
    translatePageWithActiveProviders(payload)
  )
}