import { app } from 'electron'
import { join } from 'path'
import type { LlmProviderConfig, OcrProviderConfig, TranslationSettings } from '../../../shared'

const YOUDAO_DEFAULT_ENDPOINT = 'https://openapi.youdao.com/ocrapi'
const YOUDAO_DEFAULT_LANG_TYPE = 'ja'
const YOUDAO_DEFAULT_DETECT_TYPE = '10012'
const YOUDAO_DEFAULT_IMAGE_TYPE = '1'
const YOUDAO_DEFAULT_ANGLE = '1'
const YOUDAO_DEFAULT_COLUMN = 'onecolumn'
const YOUDAO_DEFAULT_ROTATE = 'rotate'

const defaultOcrProviders: OcrProviderConfig[] = [
  {
    id: 'youdao-ocr',
    name: '有道OCR(online)',
    category: 'online',
    enabled: true,
    priority: 10,
    endpoint: YOUDAO_DEFAULT_ENDPOINT,
    appId: '',
    appSecret: '',
    langType: YOUDAO_DEFAULT_LANG_TYPE,
    detectType: YOUDAO_DEFAULT_DETECT_TYPE,
    imageType: YOUDAO_DEFAULT_IMAGE_TYPE,
    angle: YOUDAO_DEFAULT_ANGLE,
    column: YOUDAO_DEFAULT_COLUMN,
    rotate: YOUDAO_DEFAULT_ROTATE,
    notes: '接入有道智云通用文字识别API,需要填写应用ID和应用密钥'
  },
  {
    id: 'paddleocr-local',
    name: 'PaddleOCR PP-OCRv5(local)',
    category: 'local',
    enabled: false,
    priority: 20,
    commandPath: '',
    model: 'japan',
    notes:
      '填写Python虚拟环境中的python.exe,例如C:/Users/koiba/paddleocr-venv/Scripts/python.exe;默认使用PaddleOCR 3.x PP-OCRv5(lang=japan,device=gpu:0)'
  }
]

const defaultLlmProviders: LlmProviderConfig[] = [
  {
    id: 'chatgpt',
    name: 'GPT',
    enabled: false,
    priority: 10,
    baseUrl: '',
    model: '',
    apiKey: '',
    timeoutMs: 30000,
    notes: '兼容OpenAI Chat Completions接口'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    enabled: false,
    priority: 20,
    baseUrl: '',
    model: '',
    apiKey: '',
    timeoutMs: 30000,
    notes: '兼容OpenAI Chat Completions接口'
  }
]

const trimString = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')
const normalizeNullablePath = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const next = value.trim()
  return next || null
}

const mergeOcrProviders = (raw: unknown): OcrProviderConfig[] => {
  const input = Array.isArray(raw) ? raw : []
  const rawMap = new Map(input.filter(Boolean).map((item: any) => [String(item.id || ''), item]))

  return defaultOcrProviders.map((base) => {
    const legacyId = base.id === 'paddleocr-local' ? 'tesseract-local' : base.id
    const current = rawMap.get(base.id) ?? rawMap.get(legacyId) ?? {}
    return {
      ...base,
      enabled: typeof current.enabled === 'boolean' ? current.enabled : base.enabled,
      priority: Number.isFinite(current.priority) ? Number(current.priority) : base.priority,
      endpoint: trimString(current.endpoint) || base.endpoint,
      apiKey: trimString(current.apiKey) || base.apiKey,
      appId: trimString(current.appId) || base.appId,
      appSecret: trimString(current.appSecret) || base.appSecret,
      langType: trimString(current.langType) || base.langType,
      detectType: trimString(current.detectType) || base.detectType,
      imageType: trimString(current.imageType) || base.imageType,
      angle: trimString(current.angle) || base.angle,
      column: trimString(current.column) || base.column,
      rotate: trimString(current.rotate) || base.rotate,
      commandPath: trimString(current.commandPath),
      model: trimString(current.model) || base.model,
      notes: trimString(current.notes) || base.notes
    }
  })
}

const mergeLlmProviders = (raw: unknown): LlmProviderConfig[] => {
  const input = Array.isArray(raw) ? raw : []
  const rawMap = new Map(input.filter(Boolean).map((item: any) => [String(item.id || ''), item]))

  return defaultLlmProviders.map((base) => {
    const current = rawMap.get(base.id) ?? {}
    return {
      ...base,
      enabled: typeof current.enabled === 'boolean' ? current.enabled : base.enabled,
      priority: Number.isFinite(current.priority) ? Number(current.priority) : base.priority,
      baseUrl: trimString(current.baseUrl),
      model: trimString(current.model),
      apiKey: trimString(current.apiKey),
      timeoutMs: Number.isFinite(current.timeoutMs) ? Math.max(3000, Number(current.timeoutMs)) : base.timeoutMs,
      notes: trimString(current.notes) || base.notes
    }
  })
}

export const getDefaultTranslationCacheDirs = () => {
  const baseDir = join(app.getPath('userData'), 'translation-cache')
  return {
    ocrDir: join(baseDir, 'ocr'),
    translationDir: join(baseDir, 'translation')
  }
}

export const createDefaultTranslationSettings = (): TranslationSettings => ({
  targetLang: 'zh-CN',
  activeOcrProviderId: defaultOcrProviders[0]?.id ?? null,
  activeLlmProviderId: defaultLlmProviders[0]?.id ?? null,
  ocrProviders: defaultOcrProviders.map((item) => ({ ...item })),
  llmProviders: defaultLlmProviders.map((item) => ({ ...item })),
  cache: {
    ocrDir: null,
    translationDir: null
  }
})

export const normalizeTranslationSettings = (raw: Partial<TranslationSettings> | null | undefined): TranslationSettings => {
  const base = createDefaultTranslationSettings()
  const mergedOcrProviders = mergeOcrProviders(raw?.ocrProviders)
  const mergedLlmProviders = mergeLlmProviders(raw?.llmProviders)

  const rawActiveOcrProviderId = trimString(raw?.activeOcrProviderId)
  const activeOcrProviderId = rawActiveOcrProviderId === 'tesseract-local' ? 'paddleocr-local' : rawActiveOcrProviderId
  const activeLlmProviderId = trimString(raw?.activeLlmProviderId)

  return {
    targetLang: trimString(raw?.targetLang) || base.targetLang,
    activeOcrProviderId:
      mergedOcrProviders.some((item) => item.id === activeOcrProviderId)
        ? activeOcrProviderId
        : base.activeOcrProviderId,
    activeLlmProviderId:
      mergedLlmProviders.some((item) => item.id === activeLlmProviderId)
        ? activeLlmProviderId
        : base.activeLlmProviderId,
    ocrProviders: mergedOcrProviders,
    llmProviders: mergedLlmProviders,
    cache: {
      ocrDir: normalizeNullablePath(raw?.cache?.ocrDir),
      translationDir: normalizeNullablePath(raw?.cache?.translationDir)
    }
  }
}