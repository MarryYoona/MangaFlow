import { ipcMain } from 'electron'
import { IPC_SEARCH } from '../../shared'
import {
  bindSessionWebContents,
  closeSearchSession,
  downloadChapter,
  getSearchWebviewPreloadURL,
  getSessionPageContext,
  openSearchSession,
  setSessionCapturedRequestHeaders,
  setSessionCapturedRestoreMap,
  setSessionCapturedScrambleSeed
} from '../app/search/service'
import type {
  SearchCapturedRequestHeaders,
  SearchCapturedRestoreMap
} from '../../shared/types/search'

let registered = false

export const registerSearchIpc = (): void => {
  if (registered) return
  registered = true

  ipcMain.handle(IPC_SEARCH.initializeWorkspace, async (_, entryUrl: string) => openSearchSession(entryUrl))
  ipcMain.handle(IPC_SEARCH.releaseWorkspace, async (_, workspaceId: string) => closeSearchSession(workspaceId))

  ipcMain.handle(
    IPC_SEARCH.startChapterDownload,
    async (_, workspaceId: string, pageUrl: string, targetFolder: string, saveName?: string) =>
      downloadChapter(workspaceId, pageUrl, targetFolder, saveName)
  )

  ipcMain.handle(IPC_SEARCH.attachActiveWebview, async (_, workspaceId: string, wcId: number) =>
    bindSessionWebContents(workspaceId, wcId)
  )

  ipcMain.handle(IPC_SEARCH.capturePageSnapshot, async (_, workspaceId: string) =>
    getSessionPageContext(workspaceId)
  )

  ipcMain.handle(IPC_SEARCH.getWebviewPreloadURL, async () =>
    getSearchWebviewPreloadURL()
  )

  ipcMain.handle(
    IPC_SEARCH.setCapturedRequestHeaders,
    async (_, workspaceId: string, payload: SearchCapturedRequestHeaders) =>
      setSessionCapturedRequestHeaders(workspaceId, payload)
  )

  ipcMain.handle(
    IPC_SEARCH.setCapturedScrambleSeed,
    async (_, workspaceId: string, seed: string) =>
      setSessionCapturedScrambleSeed(workspaceId, seed)
  )

  ipcMain.handle(
    IPC_SEARCH.setCapturedRestoreMap,
    async (_, workspaceId: string, payload: SearchCapturedRestoreMap) =>
      setSessionCapturedRestoreMap(workspaceId, payload)
  )
}