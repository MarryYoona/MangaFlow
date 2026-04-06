import { ipcRenderer } from 'electron'
import type { IpcSearchContracts } from '../../shared'
import { IPC_SEARCH } from '../../shared'

export const searchAPI = {
  initializeWorkspace: (...args: IpcSearchContracts['initializeWorkspace']['req']) =>
    ipcRenderer.invoke(IPC_SEARCH.initializeWorkspace, ...args) as Promise<IpcSearchContracts['initializeWorkspace']['res']>,

  releaseWorkspace: (...args: IpcSearchContracts['releaseWorkspace']['req']) =>
    ipcRenderer.invoke(IPC_SEARCH.releaseWorkspace, ...args) as Promise<IpcSearchContracts['releaseWorkspace']['res']>,

  startChapterDownload: (...args: IpcSearchContracts['startChapterDownload']['req']) =>
    ipcRenderer.invoke(IPC_SEARCH.startChapterDownload, ...args) as Promise<IpcSearchContracts['startChapterDownload']['res']>,

  attachActiveWebview: (...args: IpcSearchContracts['attachActiveWebview']['req']) =>
    ipcRenderer.invoke(IPC_SEARCH.attachActiveWebview, ...args) as Promise<IpcSearchContracts['attachActiveWebview']['res']>,

  capturePageSnapshot: (...args: IpcSearchContracts['capturePageSnapshot']['req']) =>
    ipcRenderer.invoke(IPC_SEARCH.capturePageSnapshot, ...args) as Promise<IpcSearchContracts['capturePageSnapshot']['res']>,

  getWebviewPreloadURL: (...args: IpcSearchContracts['getWebviewPreloadURL']['req']) =>
    ipcRenderer.invoke(IPC_SEARCH.getWebviewPreloadURL, ...args) as Promise<IpcSearchContracts['getWebviewPreloadURL']['res']>,

  setCapturedRequestHeaders: (...args: IpcSearchContracts['setCapturedRequestHeaders']['req']) =>
    ipcRenderer.invoke(IPC_SEARCH.setCapturedRequestHeaders, ...args) as Promise<IpcSearchContracts['setCapturedRequestHeaders']['res']>,

  setCapturedScrambleSeed: (...args: IpcSearchContracts['setCapturedScrambleSeed']['req']) =>
    ipcRenderer.invoke(IPC_SEARCH.setCapturedScrambleSeed, ...args) as Promise<IpcSearchContracts['setCapturedScrambleSeed']['res']>,

  setCapturedRestoreMap: (...args: IpcSearchContracts['setCapturedRestoreMap']['req']) =>
    ipcRenderer.invoke(IPC_SEARCH.setCapturedRestoreMap, ...args) as Promise<IpcSearchContracts['setCapturedRestoreMap']['res']>
}