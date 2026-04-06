export const IPC_WINDOW = {
  minimize: 'window:minimize',
  maximize: 'window:maximize',
  close: 'window:close'
} as const

export const IPC_FILE = {
  getDefaultPath: 'file:get-default-path',
  readDir: 'file:read-dir',
  deepSearch: 'file:deep-search',
  createFolder: 'file:create-folder',
  rename: 'file:rename',
  delete: 'file:delete',
  paste: 'file:paste',
  open: 'file:open',
  exists: 'file:exists',
  selectDirectory: 'file:select-directory',
  selectFile: 'file:select-file'
} as const

export const IPC_LIBRARY = {
  getMangaInfo: 'library:get-manga-info'
} as const

export const IPC_READER = {
  getChapterImages: 'reader:get-chapter-images',
  getPrefs: 'reader:get-prefs',
  setPrefs: 'reader:set-prefs'
} as const

export const IPC_SETTINGS = {
  getAppSettings: 'settings:get-app-settings',
  updateAppSettings: 'settings:update-app-settings'
} as const

export const IPC_SCRIPT = {
  list: 'script:list',
  import: 'script:import',
  remove: 'script:remove',
  toggleEnabled: 'script:toggle-enabled'
} as const

export const IPC_SEARCH = {
  initializeWorkspace: 'search:initialize-workspace',
  releaseWorkspace: 'search:release-workspace',
  discoverChaptersFromPage: 'search:discover-chapters-from-page',
  startChapterDownload: 'search:start-chapter-download',
  attachActiveWebview: 'search:attach-active-webview',
  capturePageSnapshot: 'search:capture-page-snapshot',
  getWebviewPreloadURL: 'search:get-webview-preload-url',
  setCapturedRequestHeaders: 'search:set-captured-request-headers',
  setCapturedScrambleSeed: 'search:set-captured-scramble-seed',
  setCapturedRestoreMap: 'search:set-captured-restore-map'
} as const

export const IPC_AI = {
  translate: 'ai:translate'
} as const

export const IPC_TRANSLATION = {
  openWorkbench: 'translation:open-workbench',
  closeWorkbench: 'translation:close-workbench',
  getSettings: 'translation:get-settings',
  updateSettings: 'translation:update-settings',
  listProviderHealth: 'translation:list-provider-health',
  getCacheStats: 'translation:get-cache-stats',
  clearCache: 'translation:clear-cache',
  testProvider: 'translation:test-provider',
  translatePage: 'translation:translate-page'
} as const