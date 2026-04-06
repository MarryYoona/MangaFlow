export interface UseSearchControllerOptions {
  getWebview: () => any | null
  isWebviewReady?: () => boolean
  onAfterLayoutChanged?: () => void
}

export interface WorkspaceWebviewSectionExpose {
  getWebview: () => any | null
  getWrapperEl: () => HTMLElement | null
  isReady: () => boolean
  scrollTopLeft: () => Promise<void>
}

export interface LogSectionExpose {
  getBodyEl: () => HTMLElement | null
  scrollTop: () => void
}