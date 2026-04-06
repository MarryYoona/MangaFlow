export type SearchSession = {
  sessionId: string
  scriptId: string
}

export interface SearchPageSnapshot {
  href: string
  title: string
  userAgent: string
  cookie: string
}

export type SearchMangaItem = {
  id: string
  title: string
  cover?: string
}

export type SearchChapterItem = {
  id: string
  title: string
}

export type DownloadChapterResult = {
  ok: boolean
  saveDir: string
  successCount: number
  failCount: number
  errors: string[]
}

export type SearchCapturedRequestHeaders = {
  requestUrl: string
  method: string
  headers: Record<string, string>
  capturedAt: number
}

export type SearchGridMapPair = [number, number]

export type SearchRestoreMap = Record<string, SearchGridMapPair>

export type SearchCapturedRestoreMap = {
  requestUrl?: string
  episodeId?: string
  titleId?: string
  seed?: string
  rows: number
  cols: number
  map: SearchRestoreMap
  capturedAt: number
}

export type SearchWebviewRuntimeMessage =
  | {
      type: 'preload-ready'
      href: string
      ua: string
      capturedAt: number
    }
  | {
      type: 'debug'
      message: string
      extra?: any
      capturedAt: number
    }
  | {
      type: 'request-headers'
      requestUrl: string
      method: string
      headers: Record<string, string>
      capturedAt: number
    }
  | {
      type: 'scramble-seed'
      seed: string
      href: string
      capturedAt: number
    }
  | {
      type: 'restore-map'
      requestUrl?: string
      episodeId?: string
      titleId?: string
      seed?: string
      rows: number
      cols: number
      map: Record<string, [number, number]>
      capturedAt: number
    }