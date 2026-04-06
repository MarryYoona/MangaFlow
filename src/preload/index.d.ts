import type { ElectronAPI } from '@electron-toolkit/preload'
import type {
  FsEntry,
  MangaInfo,
  ReaderImage,
  PastePayload,
  AppSettings,
  ReaderPrefs,
  ScriptMeta,
  SearchSession,
  TranslateRes,
  TranslationPageResult,
  TranslationCacheStats,
  TranslationClearCacheTarget,
  TranslationProviderHealth,
  TranslationProviderKind,
  TranslationProviderTestResult,
  TranslationSettings,
  IpcFileContracts,
  IpcLibraryContracts,
  IpcReaderContracts,
  IpcSettingsContracts,
  IpcScriptContracts,
  IpcSearchContracts,
  IpcAiContracts,
  IpcTranslationContracts
} from '../shared'

export type FileSystemEntry = FsEntry

export interface FileAPI {
  getDefaultPath: () => Promise<IpcFileContracts['getDefaultPath']['res']>
  readDir: (...args: IpcFileContracts['readDir']['req']) => Promise<FileSystemEntry[]>
  deepSearch: (...args: IpcFileContracts['deepSearch']['req']) => Promise<FileSystemEntry[]>
  openPath: (...args: IpcFileContracts['open']['req']) => Promise<string>
  createFolder: (...args: IpcFileContracts['createFolder']['req']) => Promise<string>
  rename: (...args: IpcFileContracts['rename']['req']) => Promise<boolean>
  deleteItems: (...args: IpcFileContracts['delete']['req']) => Promise<boolean>
  pasteItems: (
    operation: PastePayload['operation'],
    sources: PastePayload['sources'],
    destFolder: PastePayload['destFolder']
  ) => Promise<boolean>
  pathExists: (...args: IpcFileContracts['exists']['req']) => Promise<boolean>
  selectDirectory: (...args: IpcFileContracts['selectDirectory']['req']) => Promise<IpcFileContracts['selectDirectory']['res']>
  selectFile: (...args: IpcFileContracts['selectFile']['req']) => Promise<IpcFileContracts['selectFile']['res']>
  separator: string
}

export interface LibraryAPI {
  getMangaInfo: (...args: IpcLibraryContracts['getMangaInfo']['req']) => Promise<MangaInfo>
}

export interface ReaderAPI {
  getChapterImages: (...args: IpcReaderContracts['getChapterImages']['req']) => Promise<ReaderImage[]>
  getPrefs: () => Promise<ReaderPrefs>
  setPrefs: (...args: IpcReaderContracts['setPrefs']['req']) => Promise<ReaderPrefs>
}

export interface SettingsAPI {
  getAppSettings: () => Promise<AppSettings>
  updateAppSettings: (...args: IpcSettingsContracts['updateAppSettings']['req']) => Promise<AppSettings>
}

export interface ScriptAPI {
  list: () => Promise<ScriptMeta[]>
  importScript: (...args: IpcScriptContracts['import']['req']) => Promise<ScriptMeta>
  remove: (...args: IpcScriptContracts['remove']['req']) => Promise<boolean>
  toggleEnabled: (...args: IpcScriptContracts['toggleEnabled']['req']) => Promise<boolean>
}

export interface SearchAPI {
  initializeWorkspace: (...args: IpcSearchContracts['initializeWorkspace']['req']) => Promise<SearchSession>
  releaseWorkspace: (...args: IpcSearchContracts['releaseWorkspace']['req']) => Promise<boolean>
  startChapterDownload: (...args: IpcSearchContracts['startChapterDownload']['req']) => Promise<IpcSearchContracts['startChapterDownload']['res']>
  attachActiveWebview: (...args: IpcSearchContracts['attachActiveWebview']['req']) => Promise<boolean>
  capturePageSnapshot: (...args: IpcSearchContracts['capturePageSnapshot']['req']) => Promise<IpcSearchContracts['capturePageSnapshot']['res']>
  getWebviewPreloadURL: (...args: IpcSearchContracts['getWebviewPreloadURL']['req']) => Promise<IpcSearchContracts['getWebviewPreloadURL']['res']>
  setCapturedRequestHeaders: (...args: IpcSearchContracts['setCapturedRequestHeaders']['req']) => Promise<IpcSearchContracts['setCapturedRequestHeaders']['res']>
  setCapturedScrambleSeed: (...args: IpcSearchContracts['setCapturedScrambleSeed']['req']) => Promise<IpcSearchContracts['setCapturedScrambleSeed']['res']>
  setCapturedRestoreMap: (...args: IpcSearchContracts['setCapturedRestoreMap']['req']) => Promise<IpcSearchContracts['setCapturedRestoreMap']['res']>
}

export interface AiAPI {
  translate: (...args: IpcAiContracts['translate']['req']) => Promise<TranslateRes>
}

export interface TranslationAPI {
  openWorkbench: (...args: IpcTranslationContracts['openWorkbench']['req']) => Promise<boolean>
  closeWorkbench: (...args: IpcTranslationContracts['closeWorkbench']['req']) => Promise<boolean>
  getSettings: (...args: IpcTranslationContracts['getSettings']['req']) => Promise<TranslationSettings>
  updateSettings: (...args: IpcTranslationContracts['updateSettings']['req']) => Promise<TranslationSettings>
  listProviderHealth: (...args: IpcTranslationContracts['listProviderHealth']['req']) => Promise<TranslationProviderHealth[]>
  getCacheStats: (...args: IpcTranslationContracts['getCacheStats']['req']) => Promise<TranslationCacheStats>
  clearCache: (target: TranslationClearCacheTarget) => Promise<TranslationCacheStats>
  testProvider: (kind: TranslationProviderKind, providerId: string) => Promise<TranslationProviderTestResult>
  translatePage: (...args: IpcTranslationContracts['translatePage']['req']) => Promise<TranslationPageResult>
}

export interface WindowAPI {
  minimize: () => void
  maximize: () => void
  close: () => void
}

declare global {
  interface Window {
    electron: ElectronAPI
    fileAPI: FileAPI
    libraryAPI: LibraryAPI
    readerAPI: ReaderAPI
    windowAPI: WindowAPI
    settingsAPI: SettingsAPI
    scriptAPI: ScriptAPI
    searchAPI: SearchAPI
    aiAPI: AiAPI
    translationAPI: TranslationAPI
  }
}

export {}