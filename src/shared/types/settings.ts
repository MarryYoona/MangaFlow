import type { TranslationSettings } from './translation'

export interface ReaderPrefs {
  readingMode: 'scroll' | 'paging'
  pageMode: 'single' | 'double'
  turnDirection: 'normal' | 'japan'
  alwaysShowUI: boolean
  aiTranslate: boolean
  zoom: number
}

export interface AppSettings {
  libraryPath: string | null
  readerPrefs: ReaderPrefs
  aiProvider?: string
  translation: TranslationSettings
  corsAllowedOrigins: string[]
}