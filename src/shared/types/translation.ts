export type TranslationProviderStatus = 'ready' | 'needs_config' | 'disabled' | 'error'
export type TranslationProviderKind = 'ocr' | 'llm'
export type OcrProviderCategory = 'local' | 'online'
export type TranslationClearCacheTarget = 'ocr' | 'translation' | 'all'
export type TranslationPageMode = 'ocr-only' | 'ocr+llm'

export interface OcrProviderConfig {
  id: string
  name: string
  category: OcrProviderCategory
  enabled: boolean
  priority: number
  endpoint?: string
  apiKey?: string
  appId?: string
  appSecret?: string
  langType?: string
  detectType?: string
  imageType?: string
  angle?: string
  column?: string
  rotate?: string
  commandPath?: string
  model?: string
  notes?: string
}

export interface LlmProviderConfig {
  id: string
  name: string
  enabled: boolean
  priority: number
  baseUrl: string
  model: string
  apiKey?: string
  timeoutMs: number
  notes?: string
}

export interface TranslationCacheSettings {
  ocrDir: string | null
  translationDir: string | null
}

export interface TranslationSettings {
  targetLang: string
  activeOcrProviderId: string | null
  activeLlmProviderId: string | null
  ocrProviders: OcrProviderConfig[]
  llmProviders: LlmProviderConfig[]
  cache: TranslationCacheSettings
}

export interface TranslationProviderHealth {
  id: string
  name: string
  kind: TranslationProviderKind
  category?: OcrProviderCategory
  enabled: boolean
  configured: boolean
  implemented: boolean
  priority: number
  status: TranslationProviderStatus
  statusText: string
  baseUrl?: string
  model?: string
}

export interface TranslationCacheBucketStats {
  path: string
  files: number
  bytes: number
}

export interface TranslationCacheStats {
  ocr: TranslationCacheBucketStats
  translation: TranslationCacheBucketStats
  totalFiles: number
  totalBytes: number
}

export interface TranslationProviderTestResult {
  ok: boolean
  message: string
  latencyMs?: number
}

export interface TranslationOverlayRect {
  x: number
  y: number
  width: number
  height: number
}

export type TranslationOverlaySourceDirection = 'vertical' | 'horizontal'
export type TranslationOverlayWritingMode = 'horizontal-tb' | 'vertical-rl'

export interface TranslationOverlayPadding {
  top: number
  right: number
  bottom: number
  left: number
}

export interface TranslationOverlayBlock {
  id: string
  sourceText: string
  translatedText: string
  rect: TranslationOverlayRect
  confidence?: number
  sourceDirection?: TranslationOverlaySourceDirection
  writingMode?: TranslationOverlayWritingMode
  padding?: TranslationOverlayPadding
  lineCount?: number
}

export interface TranslationPageRequest {
  imagePath: string
  page: number
  mangaName?: string
  chapterName?: string
  targetLang?: string
}

export interface TranslationPageResult {
  page: number
  imagePath: string
  targetLang: string
  mode: TranslationPageMode
  fromCache: boolean
  ocrProvider: string
  llmProvider: string | null
  blocks: TranslationOverlayBlock[]
}