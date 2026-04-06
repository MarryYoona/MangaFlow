import { ipcRenderer } from 'electron'
import { IPC_TRANSLATION, type IpcTranslationContracts } from '../../shared'

export const translationAPI = {
  openWorkbench: (...args: IpcTranslationContracts['openWorkbench']['req']) =>
    ipcRenderer.invoke(
      IPC_TRANSLATION.openWorkbench,
      ...args
    ) as Promise<IpcTranslationContracts['openWorkbench']['res']>,
  closeWorkbench: (...args: IpcTranslationContracts['closeWorkbench']['req']) =>
    ipcRenderer.invoke(
      IPC_TRANSLATION.closeWorkbench,
      ...args
    ) as Promise<IpcTranslationContracts['closeWorkbench']['res']>,
  getSettings: (...args: IpcTranslationContracts['getSettings']['req']) =>
    ipcRenderer.invoke(
      IPC_TRANSLATION.getSettings,
      ...args
    ) as Promise<IpcTranslationContracts['getSettings']['res']>,
  updateSettings: (...args: IpcTranslationContracts['updateSettings']['req']) =>
    ipcRenderer.invoke(
      IPC_TRANSLATION.updateSettings,
      ...args
    ) as Promise<IpcTranslationContracts['updateSettings']['res']>,
  listProviderHealth: (...args: IpcTranslationContracts['listProviderHealth']['req']) =>
    ipcRenderer.invoke(
      IPC_TRANSLATION.listProviderHealth,
      ...args
    ) as Promise<IpcTranslationContracts['listProviderHealth']['res']>,
  getCacheStats: (...args: IpcTranslationContracts['getCacheStats']['req']) =>
    ipcRenderer.invoke(
      IPC_TRANSLATION.getCacheStats,
      ...args
    ) as Promise<IpcTranslationContracts['getCacheStats']['res']>,
  clearCache: (...args: IpcTranslationContracts['clearCache']['req']) =>
    ipcRenderer.invoke(
      IPC_TRANSLATION.clearCache,
      ...args
    ) as Promise<IpcTranslationContracts['clearCache']['res']>,
  testProvider: (...args: IpcTranslationContracts['testProvider']['req']) =>
    ipcRenderer.invoke(
      IPC_TRANSLATION.testProvider,
      ...args
    ) as Promise<IpcTranslationContracts['testProvider']['res']>,
  translatePage: (...args: IpcTranslationContracts['translatePage']['req']) =>
    ipcRenderer.invoke(
      IPC_TRANSLATION.translatePage,
      ...args
    ) as Promise<IpcTranslationContracts['translatePage']['res']>
}