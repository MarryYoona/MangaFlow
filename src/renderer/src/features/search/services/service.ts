import type {
  DownloadChapterResult,
  SearchCapturedRequestHeaders,
  SearchPageSnapshot,
  SearchSession,
  SearchCapturedRestoreMap
} from '../../../../../shared/types/search'

export const searchService = {
  initializeWorkspace: (entryUrl: string) =>
    window.searchAPI.initializeWorkspace(entryUrl) as Promise<SearchSession>,

  releaseWorkspace: (workspaceId: string) =>
    window.searchAPI.releaseWorkspace(workspaceId) as Promise<boolean>,

  attachActiveWebview: (workspaceId: string, webContentsId: number) =>
    window.searchAPI.attachActiveWebview(workspaceId, webContentsId) as Promise<boolean>,

  capturePageSnapshot: (workspaceId: string) =>
    window.searchAPI.capturePageSnapshot(workspaceId) as Promise<SearchPageSnapshot | null>,

  startChapterDownload: (
    workspaceId: string,
    pageUrl: string,
    targetFolder: string,
    saveName?: string
  ) =>
    window.searchAPI.startChapterDownload(
      workspaceId,
      pageUrl,
      targetFolder,
      saveName
    ) as Promise<DownloadChapterResult>,

  getWebviewPreloadURL: () =>
    window.searchAPI.getWebviewPreloadURL() as Promise<string>,

  setCapturedRequestHeaders: (workspaceId: string, payload: SearchCapturedRequestHeaders) =>
    window.searchAPI.setCapturedRequestHeaders(
      workspaceId,
      payload
    ) as Promise<boolean>,

  setCapturedScrambleSeed: (workspaceId: string, seed: string) =>
    window.searchAPI.setCapturedScrambleSeed(workspaceId, seed) as Promise<boolean>,

  setCapturedRestoreMap: (workspaceId: string, payload: SearchCapturedRestoreMap) =>
    window.searchAPI.setCapturedRestoreMap(workspaceId, payload) as Promise<boolean>
}