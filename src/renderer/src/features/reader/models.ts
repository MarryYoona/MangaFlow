export interface ReaderImage {
  name: string
  path: string
  dataUrl: string
}

export type ReadingMode = 'paging' | 'scroll'
export type PageMode = 'single' | 'double'
export type TurnDirection = 'normal' | 'japan'

export interface ReaderPrefs {
  readingMode: ReadingMode
  pageMode: PageMode
  turnDirection: TurnDirection
  zoom: number
  alwaysShowUI: boolean
  aiTranslate: boolean
}

export interface CanvasImage {
  img: HTMLImageElement
  loaded: boolean
  w: number
  h: number
}

export interface LayoutAnchor {
  ratio: number
  lockToBottom?: boolean
}

export interface RatioStats {
  total: number
  portrait: number
  landscape: number
  longPortrait: number
}

export interface PageViewportBox {
  page: number
  x: number
  y: number
  width: number
  height: number
}