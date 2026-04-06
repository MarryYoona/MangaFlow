import type {
  DownloadChapterResult,
  SearchCapturedRequestHeaders,
  SearchPageSnapshot,
  SearchSession,
  SearchCapturedRestoreMap
} from '../../types'

export interface IpcSearchContracts {
  initializeWorkspace: {
    req: [entryUrl: string]
    res: SearchSession
  }
  releaseWorkspace: {
    req: [workspaceId: string]
    res: boolean
  }
  startChapterDownload: {
    req: [workspaceId: string, pageUrl: string, targetFolder: string, saveName?: string]
    res: DownloadChapterResult
  }
  attachActiveWebview: {
    req: [workspaceId: string, webContentsId: number]
    res: boolean
  }
  capturePageSnapshot: {
    req: [workspaceId: string]
    res: SearchPageSnapshot | null
  }
  getWebviewPreloadURL: {
    req: []
    res: string
  }
  setCapturedRequestHeaders: {
    req: [workspaceId: string, payload: SearchCapturedRequestHeaders]
    res: boolean
  }
  setCapturedScrambleSeed: {
    req: [workspaceId: string, seed: string]
    res: boolean
  }
  setCapturedRestoreMap: {
    req: [workspaceId: string, payload: SearchCapturedRestoreMap]
    res: boolean
  }
}