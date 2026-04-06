import { createHash, randomUUID } from 'crypto'
import fs from 'fs-extra'
import sharp from 'sharp'
import { dirname, join } from 'path'
import { execFile } from 'child_process'
import { app, type BrowserWindow, type WebContents } from 'electron'
import type {
  LlmProviderConfig,
  OcrProviderConfig,
  TranslateReq,
  TranslateRes,
  TranslationCacheStats,
  TranslationClearCacheTarget,
  TranslationPageRequest,
  TranslationPageResult,
  TranslationProviderHealth,
  TranslationProviderKind,
  TranslationProviderTestResult,
  TranslationSettings,
  TranslationOverlayBlock,
  TranslationOverlayPadding,
  TranslationOverlayWritingMode
} from '../../../shared'
import { getAppSettings, updateAppSettings } from '../settings/service'
import { clearCacheByDirs, getCacheStatsByDirs } from './cache'
import { getDefaultTranslationCacheDirs, normalizeTranslationSettings } from './config'
import {
  closeTranslationWorkbenchWindow,
  closeWindowByWebContents,
  openTranslationWorkbenchWindow
} from '../../windows/translationWorkbenchWindow'
interface CachedOcrPage {
  blocks: TranslationOverlayBlock[]
  imageHash: string
  createdAt: number
}
interface ProcessedOcrImage {
  buffer: Buffer
  width: number
  height: number
}
type OcrLineDirection = 'vertical' | 'horizontal'
interface RawOcrLine {
  id: string
  text: string
  left: number
  top: number
  width: number
  height: number
  right: number
  bottom: number
  centerX: number
  centerY: number
  direction: OcrLineDirection
  confidence?: number
}
const YOUDAO_DEFAULT_ENDPOINT = 'https://openapi.youdao.com/ocrapi'
const YOUDAO_DEFAULT_LANG_TYPE = 'ja'
const YOUDAO_DEFAULT_DETECT_TYPE = '10012'
const YOUDAO_DEFAULT_IMAGE_TYPE = '1'
const YOUDAO_DEFAULT_DOC_TYPE = 'json'
const YOUDAO_DEFAULT_SIGN_TYPE = 'v3'
const YOUDAO_DEFAULT_ANGLE = '1'
const YOUDAO_DEFAULT_COLUMN = 'onecolumn'
const YOUDAO_DEFAULT_ROTATE = 'rotate'
const OCR_REGION_ALGO_VERSION = 1
const PAGE_PROMPT_VERSION = 1
const LOCAL_PADDLE_OCR_PROVIDER_ID = 'paddleocr-local'
const LOCAL_PADDLE_OCR_DEFAULT_LANG = 'japan'
const LOCAL_PADDLE_OCR_DEFAULT_DEVICE = 'gpu:0'
const LOCAL_PADDLE_OCR_VERSION = 'PP-OCRv5'
const LOCAL_PADDLE_OCR_USE_TEXTLINE_ORIENTATION = true
const LOCAL_PADDLE_OCR_HELPER_VERSION = 1
const LOCAL_PADDLE_OCR_JSON_START = '__MF_PADDLEOCR_JSON_START__'
const LOCAL_PADDLE_OCR_JSON_END = '__MF_PADDLEOCR_JSON_END__'
const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '')
const trimString = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const isConfiguredLlmProvider = (provider: LlmProviderConfig) =>
  Boolean(provider.baseUrl.trim() && provider.model.trim() && provider.apiKey?.trim())
const isConfiguredYoudaoProvider = (provider: OcrProviderConfig) =>
  Boolean(
    trimString(provider.appId) &&
    trimString(provider.appSecret) &&
    trimString(provider.endpoint || YOUDAO_DEFAULT_ENDPOINT)
  )
const isConfiguredOcrProvider = (provider: OcrProviderConfig) => {
  if (provider.category === 'local') return Boolean(provider.commandPath?.trim())
  if (provider.id === 'youdao-ocr') return isConfiguredYoudaoProvider(provider)
  return Boolean(trimString(provider.endpoint))
}
const isImplementedOcrProvider = (provider: OcrProviderConfig) =>
  provider.id === 'youdao-ocr' || provider.id === LOCAL_PADDLE_OCR_PROVIDER_ID
const normalizeLocalPaddleLang = (value: unknown) => {
  const raw = trimString(value).toLowerCase()
  if (!raw) return LOCAL_PADDLE_OCR_DEFAULT_LANG
  const aliases: Record<string, string> = {
    ja: 'japan',
    jp: 'japan',
    zh: 'ch',
    'zh-cn': 'ch',
    'zh-hans': 'ch',
    'zh-chs': 'ch',
    'zh-tw': 'chinese_cht',
    'zh-hant': 'chinese_cht',
    cht: 'chinese_cht'
  }
  return aliases[raw] || raw
}
const getLocalPaddleOcrHelperPath = () =>
  app.isPackaged
    ? join(process.resourcesPath, 'app.asar.unpacked', 'resources', 'scripts', 'paddleocr_local_runner.py')
    : join(app.getAppPath(), 'resources', 'scripts', 'paddleocr_local_runner.py')
const buildProviderHealth = (
  provider: OcrProviderConfig | LlmProviderConfig,
  kind: TranslationProviderKind
): TranslationProviderHealth => {
  const enabled = provider.enabled
  const configured =
    kind === 'llm'
      ? isConfiguredLlmProvider(provider as LlmProviderConfig)
      : isConfiguredOcrProvider(provider as OcrProviderConfig)
  const implemented = kind === 'llm' || isImplementedOcrProvider(provider as OcrProviderConfig)
  const status = !enabled
    ? 'disabled'
    : configured && implemented
      ? 'ready'
      : configured
        ? 'error'
        : 'needs_config'
  return {
    id: provider.id,
    name: provider.name,
    kind,
    category: kind === 'ocr' ? (provider as OcrProviderConfig).category : undefined,
    enabled,
    configured,
    implemented,
    priority: provider.priority,
    status,
    statusText:
      status === 'ready'
        ? '已就绪'
        : status === 'disabled'
          ? '已禁用'
          : status === 'needs_config'
            ? '待配置'
            : '已配置',
    baseUrl: 'baseUrl' in provider ? provider.baseUrl : undefined,
    model: 'langType' in provider ? provider.langType || provider.model : provider.model
  }
}
const resolveCacheDirs = (settings: TranslationSettings) => {
  const defaults = getDefaultTranslationCacheDirs()
  return {
    ocrDir: settings.cache.ocrDir || defaults.ocrDir,
    translationDir: settings.cache.translationDir || defaults.translationDir
  }
}
const sortProvidersByPriority = <T extends { priority: number; id: string }>(providers: T[]): T[] =>
  [...providers].sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))
const getRunnableLlmProviders = (settings: TranslationSettings): LlmProviderConfig[] =>
  sortProvidersByPriority(settings.llmProviders.filter((item) => item.enabled && isConfiguredLlmProvider(item)))
const getRunnableOcrProviders = (settings: TranslationSettings): OcrProviderConfig[] =>
  sortProvidersByPriority(
    settings.ocrProviders.filter(
      (item) => item.enabled && isConfiguredOcrProvider(item) && isImplementedOcrProvider(item)
    )
  )
const getPreferredLlmProviderId = (settings: TranslationSettings): string | null => {
  const runnable = getRunnableLlmProviders(settings)
  if (runnable[0]) return runnable[0].id
  const enabled = sortProvidersByPriority(settings.llmProviders.filter((item) => item.enabled))
  return enabled[0]?.id ?? null
}
const getPreferredOcrProviderId = (settings: TranslationSettings): string | null => {
  const runnable = getRunnableOcrProviders(settings)
  if (runnable[0]) return runnable[0].id
  const enabled = sortProvidersByPriority(settings.ocrProviders.filter((item) => item.enabled))
  return enabled[0]?.id ?? null
}
const applyAutomaticProviderSelection = (settings: TranslationSettings): TranslationSettings => ({
  ...settings,
  activeOcrProviderId: getPreferredOcrProviderId(settings),
  activeLlmProviderId: getPreferredLlmProviderId(settings)
})
const buildProviderFailureMessage = (
  kind: 'OCR' | 'LLM',
  attempts: Array<{ providerName: string; reason: string }>
) => {
  const summary = attempts.map((item) => `${item.providerName}: ${item.reason}`).join('；')
  return `已启用的${kind}提供器均不可用${summary}`
}
const ensureCacheFile = async (filePath: string) => {
  await fs.ensureDir(dirname(filePath))
}
const buildTranslationCacheKey = (provider: LlmProviderConfig, req: TranslateReq) => {
  const hash = createHash('sha256')
  hash.update(
    JSON.stringify({
      providerId: provider.id,
      model: provider.model,
      baseUrl: trimTrailingSlash(provider.baseUrl),
      from: req.from || 'auto',
      to: req.to,
      text: req.text,
      promptVersion: 1
    })
  )
  return hash.digest('hex')
}
const extractMessageText = (payload: any): string => {
  const content = payload?.choices?.[0]?.message?.content
  if (typeof content === 'string') return content.trim()
  if (Array.isArray(content)) {
    return content
      .map((item) => (typeof item?.text === 'string' ? item.text : ''))
      .join('')
      .trim()
  }
  return ''
}
const callOpenAiCompatibleTranslate = async (
  provider: LlmProviderConfig,
  req: TranslateReq
): Promise<string> => {
  const response = await fetch(`${trimTrailingSlash(provider.baseUrl)}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey?.trim() || ''}`
    },
    body: JSON.stringify({
      model: provider.model,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'You are a manga translation engine. Preserve tone, keep it concise, do not explain the plot, and output only the translated text.'
        },
        {
          role: 'user',
          content: `Translate from ${req.from || 'auto-detect'} to ${req.to}.\n\n${req.text}`
        }
      ]
    }),
    signal: AbortSignal.timeout(Math.max(3000, provider.timeoutMs || 30000))
  })
  if (!response.ok) {
    const message = await response.text().catch(() => '')
    throw new Error(`翻译请求失败(${response.status}):${message || '服务端未返回更多信息'}`)
  }
  const payload = await response.json()
  const text = extractMessageText(payload)
  if (!text) {
    throw new Error('翻译响应为空')
  }
  return text
}
const preprocessImageForOcr = async (imagePath: string): Promise<ProcessedOcrImage> => {
  const base = sharp(imagePath).rotate().flatten({ background: '#ffffff' })
  const metadata = await base.metadata()
  const originalWidth = Math.max(1, metadata.width || 1)
  const originalHeight = Math.max(1, metadata.height || 1)
  let width = Math.min(originalWidth, 1800)
  let quality = 82
  let attempt = 0
  let buffer = await base.resize({ width, withoutEnlargement: true }).jpeg({ quality }).toBuffer()
  let out = await sharp(buffer).metadata()
  while (buffer.byteLength > 950000 && attempt < 6) {
    quality = Math.max(55, quality - 6)
    width = Math.max(900, Math.round(width * 0.88))
    buffer = await base.resize({ width, withoutEnlargement: true }).jpeg({ quality }).toBuffer()
    out = await sharp(buffer).metadata()
    attempt += 1
  }
  return {
    buffer,
    width: Math.max(1, out.width || width),
    height: Math.max(1, out.height || Math.round((originalHeight / originalWidth) * width))
  }
}
const hashBuffer = (buffer: Buffer) => createHash('sha256').update(buffer).digest('hex')
const buildOcrCacheKey = (provider: OcrProviderConfig, imageHash: string) => {
  const hash = createHash('sha256')
  const payload =
    provider.id === LOCAL_PADDLE_OCR_PROVIDER_ID
      ? {
          providerId: provider.id,
          commandPath: trimString(provider.commandPath),
          lang: normalizeLocalPaddleLang(provider.model),
          device: LOCAL_PADDLE_OCR_DEFAULT_DEVICE,
          ocrVersion: LOCAL_PADDLE_OCR_VERSION,
          useTextlineOrientation: LOCAL_PADDLE_OCR_USE_TEXTLINE_ORIENTATION,
          helperVersion: LOCAL_PADDLE_OCR_HELPER_VERSION,
          imageHash,
          regionAlgoVersion: OCR_REGION_ALGO_VERSION,
          promptVersion: 1
        }
      : {
          providerId: provider.id,
          endpoint: trimTrailingSlash(provider.endpoint || YOUDAO_DEFAULT_ENDPOINT),
          appId: trimString(provider.appId),
          langType: provider.langType || YOUDAO_DEFAULT_LANG_TYPE,
          detectType: provider.detectType || YOUDAO_DEFAULT_DETECT_TYPE,
          angle: provider.angle || YOUDAO_DEFAULT_ANGLE,
          column: provider.column || YOUDAO_DEFAULT_COLUMN,
          rotate: provider.rotate || YOUDAO_DEFAULT_ROTATE,
          imageHash,
          regionAlgoVersion: OCR_REGION_ALGO_VERSION,
          promptVersion: 1
        }
  hash.update(JSON.stringify(payload))
  return hash.digest('hex')
}
const buildPageTranslationCacheKey = (
  ocrCacheKey: string,
  llmProvider: LlmProviderConfig,
  targetLang: string
) => {
  const hash = createHash('sha256')
  hash.update(
    JSON.stringify({
      ocrCacheKey,
      llmProviderId: llmProvider.id,
      baseUrl: trimTrailingSlash(llmProvider.baseUrl),
      model: llmProvider.model,
      targetLang,
      promptVersion: PAGE_PROMPT_VERSION
    })
  )
  return hash.digest('hex')
}
const clampNumber = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const normalizePadding = (padding: TranslationOverlayPadding): TranslationOverlayPadding => ({
  top: clampNumber(padding.top, 0, 0.35),
  right: clampNumber(padding.right, 0, 0.35),
  bottom: clampNumber(padding.bottom, 0, 0.35),
  left: clampNumber(padding.left, 0, 0.35)
})
const createOverlayBlock = (
  id: string,
  text: string,
  left: number,
  top: number,
  width: number,
  height: number,
  imageWidth: number,
  imageHeight: number,
  confidence?: number,
  direction: OcrLineDirection = 'horizontal',
  lineCount = 1,
  writingMode: TranslationOverlayWritingMode = direction === 'vertical'
    ? 'vertical-rl'
    : 'horizontal-tb',
  padding: TranslationOverlayPadding = { top: 0.12, right: 0.12, bottom: 0.12, left: 0.12 }
): TranslationOverlayBlock => {
  const minWidthRatio = Math.min(1, 1 / Math.max(1, imageWidth))
  const minHeightRatio = Math.min(1, 1 / Math.max(1, imageHeight))
  const x = clampNumber(left / imageWidth, 0, Math.max(0, 1 - minWidthRatio))
  const y = clampNumber(top / imageHeight, 0, Math.max(0, 1 - minHeightRatio))
  const widthRatio = clampNumber(width / imageWidth, minWidthRatio, 1 - x)
  const heightRatio = clampNumber(height / imageHeight, minHeightRatio, 1 - y)
  return {
    id,
    sourceText: text.trim(),
    translatedText: text.trim(),
    rect: {
      x,
      y,
      width: widthRatio,
      height: heightRatio
    },
    confidence,
    sourceDirection: direction,
    writingMode,
    padding: normalizePadding(padding),
    lineCount
  }
}
const resolveOcrDirection = (
  text: string,
  width: number,
  height: number,
  directionHint?: unknown
): OcrLineDirection => {
  const hint = String(directionHint || '')
    .trim()
    .toLowerCase()
  if (hint === 'v' || hint === 'vertical') return 'vertical'
  if (hint === 'h' || hint === 'horizontal') return 'horizontal'
  const compactText = text.replace(/\s+/g, '')
  if (height >= width * 1.45) return 'vertical'
  if (compactText.length <= 2 && height >= width * 1.15) return 'vertical'
  return 'horizontal'
}
const createRawOcrLine = (
  id: string,
  text: string,
  left: number,
  top: number,
  width: number,
  height: number,
  confidence?: number,
  directionHint?: unknown
): RawOcrLine => {
  const normalizedText = text.trim()
  const direction = resolveOcrDirection(normalizedText, width, height, directionHint)
  return {
    id,
    text: normalizedText,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    centerX: left + width / 2,
    centerY: top + height / 2,
    direction,
    confidence
  }
}
const overlapLength = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
  Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart))
const overlapRatio = (aStart: number, aEnd: number, bStart: number, bEnd: number) => {
  const overlap = overlapLength(aStart, aEnd, bStart, bEnd)
  const base = Math.max(1, Math.min(aEnd - aStart, bEnd - bStart))
  return overlap / base
}
const axisGap = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
  Math.max(0, Math.max(aStart, bStart) - Math.min(aEnd, bEnd))
const intersectionArea = (a: RawOcrLine, b: RawOcrLine) =>
  overlapLength(a.left, a.right, b.left, b.right) * overlapLength(a.top, a.bottom, b.top, b.bottom)
const isMostlyContained = (a: RawOcrLine, b: RawOcrLine) => {
  const inter = intersectionArea(a, b)
  const minArea = Math.max(1, Math.min(a.width * a.height, b.width * b.height))
  return inter / minArea >= 0.72
}
const shouldMergeOcrLines = (a: RawOcrLine, b: RawOcrLine) => {
  const intersects =
    axisGap(a.left, a.right, b.left, b.right) === 0 &&
    axisGap(a.top, a.bottom, b.top, b.bottom) === 0
  if (intersects || isMostlyContained(a, b)) return true
  if (a.direction !== b.direction) return false
  const avgWidth = (a.width + b.width) / 2
  const avgHeight = (a.height + b.height) / 2
  if (a.direction === 'vertical') {
    const primaryGap = axisGap(a.left, a.right, b.left, b.right)
    const secondaryGap = axisGap(a.top, a.bottom, b.top, b.bottom)
    const crossOverlap = overlapRatio(a.top, a.bottom, b.top, b.bottom)
    const columnGapLimit = clampNumber(avgWidth * 2.1, 10, 52)
    const spanGapLimit = clampNumber(avgHeight * 0.28, 10, 48)
    return crossOverlap >= 0.26 && primaryGap <= columnGapLimit && secondaryGap <= spanGapLimit
  }
  const primaryGap = axisGap(a.top, a.bottom, b.top, b.bottom)
  const secondaryGap = axisGap(a.left, a.right, b.left, b.right)
  const crossOverlap = overlapRatio(a.left, a.right, b.left, b.right)
  const rowGapLimit = clampNumber(avgHeight * 1.45, 8, 28)
  const spanGapLimit = clampNumber(avgWidth * 0.14, 10, 64)
  return crossOverlap >= 0.2 && primaryGap <= rowGapLimit && secondaryGap <= spanGapLimit
}
const sortClusterLines = (lines: RawOcrLine[], direction: OcrLineDirection) => {
  const copy = [...lines]
  if (direction === 'vertical') {
    return copy.sort((a, b) => {
      const xGap = Math.abs(b.centerX - a.centerX)
      if (xGap > Math.max(a.width, b.width) * 0.65) return b.centerX - a.centerX
      return a.top - b.top
    })
  }
  return copy.sort((a, b) => {
    const yGap = Math.abs(a.centerY - b.centerY)
    if (yGap > Math.max(a.height, b.height) * 0.65) return a.top - b.top
    return a.left - b.left
  })
}
interface RegionCandidate {
  id: string
  sourceText: string
  confidence?: number
  direction: OcrLineDirection
  lineCount: number
  writingMode: TranslationOverlayWritingMode
  padding: TranslationOverlayPadding
  ordered: RawOcrLine[]
  coreLeft: number
  coreTop: number
  coreRight: number
  coreBottom: number
  left: number
  top: number
  right: number
  bottom: number
}
const finalizeCandidateRect = (
  candidate: RegionCandidate,
  imageWidth: number,
  imageHeight: number
) => {
  candidate.left = clampNumber(candidate.left, 0, imageWidth)
  candidate.top = clampNumber(candidate.top, 0, imageHeight)
  candidate.right = clampNumber(candidate.right, 0, imageWidth)
  candidate.bottom = clampNumber(candidate.bottom, 0, imageHeight)
  candidate.left = Math.min(candidate.left, candidate.coreLeft)
  candidate.top = Math.min(candidate.top, candidate.coreTop)
  candidate.right = Math.max(candidate.right, candidate.coreRight)
  candidate.bottom = Math.max(candidate.bottom, candidate.coreBottom)
}
const buildRegionCandidate = (
  cluster: RawOcrLine[],
  direction: OcrLineDirection,
  imageWidth: number,
  imageHeight: number,
  index: number
): RegionCandidate | null => {
  const ordered = sortClusterLines(cluster, direction)
  const sourceText = ordered
    .map((item) => item.text)
    .filter(Boolean)
    .join('\n')
    .trim()
  if (!sourceText) return null
  const coreLeft = Math.min(...ordered.map((item) => item.left))
  const coreTop = Math.min(...ordered.map((item) => item.top))
  const coreRight = Math.max(...ordered.map((item) => item.right))
  const coreBottom = Math.max(...ordered.map((item) => item.bottom))
  const coreWidth = Math.max(1, coreRight - coreLeft)
  const coreHeight = Math.max(1, coreBottom - coreTop)
  const coreCenterX = (coreLeft + coreRight) / 2
  const coreCenterY = (coreTop + coreBottom) / 2
  const avgWidth = ordered.reduce((total, item) => total + item.width, 0) / ordered.length
  const avgHeight = ordered.reduce((total, item) => total + item.height, 0) / ordered.length
  const confidenceValues = ordered
    .map((item) => item.confidence)
    .filter((item): item is number => typeof item === 'number' && Number.isFinite(item))
  const avgConfidence =
    confidenceValues.length > 0
      ? confidenceValues.reduce((total, item) => total + item, 0) / confidenceValues.length
      : undefined
  const compactTextLength = sourceText.replace(/\s+/g, '').length
  const verticalLike = direction === 'vertical' || coreHeight > coreWidth * 1.35
  const padX = verticalLike
    ? clampNumber(Math.max(avgWidth * 0.6, coreWidth * 0.21), 15, 38)
    : clampNumber(Math.max(avgWidth * 0.44, coreWidth * 0.15), 18, 46)
  const padY = verticalLike
    ? clampNumber(Math.max(avgHeight * 0.26, coreHeight * 0.1), 13, 30)
    : clampNumber(Math.max(avgHeight * 0.42, coreHeight * 0.18), 15, 40)
  const targetWidth = verticalLike
    ? clampNumber(
        Math.max(coreWidth + padX * 2.7, avgWidth * 2.9, compactTextLength <= 4 ? 78 : 94),
        Math.min(52, imageWidth),
        Math.max(52, Math.min(imageWidth * 0.3, 144))
      )
    : clampNumber(
        Math.max(coreWidth + padX * 2.5, avgWidth * 2.08, compactTextLength <= 5 ? 134 : 162),
        Math.min(76, imageWidth),
        Math.max(76, Math.min(imageWidth * 0.62, 320))
      )
  const targetHeight = verticalLike
    ? clampNumber(
        Math.max(coreHeight + padY * 2.55, avgHeight * 1.5, compactTextLength <= 6 ? 98 : 118),
        Math.min(64, imageHeight),
        Math.max(64, Math.min(imageHeight * 0.62, 340))
      )
    : clampNumber(
        Math.max(coreHeight + padY * 2.35, avgHeight * 2.34, ordered.length > 1 ? 90 : 74),
        Math.min(48, imageHeight),
        Math.max(48, Math.min(imageHeight * 0.3, 184))
      )
  const candidate: RegionCandidate = {
    id: `region-${index + 1}`,
    sourceText,
    confidence: avgConfidence,
    direction: verticalLike ? 'vertical' : 'horizontal',
    lineCount: ordered.length,
    writingMode: verticalLike ? 'vertical-rl' : 'horizontal-tb',
    padding: verticalLike
      ? { top: 0.16, right: 0.2, bottom: 0.16, left: 0.2 }
      : { top: 0.18, right: 0.18, bottom: 0.18, left: 0.18 },
    ordered,
    coreLeft,
    coreTop,
    coreRight,
    coreBottom,
    left: coreCenterX - targetWidth / 2,
    top: coreCenterY - targetHeight / 2,
    right: coreCenterX + targetWidth / 2,
    bottom: coreCenterY + targetHeight / 2
  }
  finalizeCandidateRect(candidate, imageWidth, imageHeight)
  return candidate
}
const candidateArea = (candidate: RegionCandidate) =>
  Math.max(1, candidate.right - candidate.left) * Math.max(1, candidate.bottom - candidate.top)
const candidateWidth = (candidate: RegionCandidate) => Math.max(1, candidate.right - candidate.left)
const candidateHeight = (candidate: RegionCandidate) =>
  Math.max(1, candidate.bottom - candidate.top)
const candidateTextLength = (candidate: RegionCandidate) =>
  candidate.sourceText.replace(/\s+/g, '').length
const shouldMergeRegionCandidates = (a: RegionCandidate, b: RegionCandidate) => {
  const xGap = axisGap(a.left, a.right, b.left, b.right)
  const yGap = axisGap(a.top, a.bottom, b.top, b.bottom)
  const xOverlap = overlapRatio(a.left, a.right, b.left, b.right)
  const yOverlap = overlapRatio(a.top, a.bottom, b.top, b.bottom)
  const intersects = xGap === 0 && yGap === 0
  if (intersects) return true
  const aSmall = candidateTextLength(a) <= 4 || candidateArea(a) <= 3600
  const bSmall = candidateTextLength(b) <= 4 || candidateArea(b) <= 3600
  const sameDirection = a.direction === b.direction
  if (sameDirection && a.direction === 'vertical') {
    if (
      yOverlap >= 0.42 &&
      xGap <= clampNumber((candidateWidth(a) + candidateWidth(b)) * 0.42, 10, 36)
    ) {
      return true
    }
    if ((aSmall || bSmall) && yOverlap >= 0.18 && xGap <= 22) return true
  }
  if (sameDirection && a.direction === 'horizontal') {
    if (
      xOverlap >= 0.34 &&
      yGap <= clampNumber((candidateHeight(a) + candidateHeight(b)) * 0.45, 10, 28)
    ) {
      return true
    }
    if ((aSmall || bSmall) && xOverlap >= 0.18 && yGap <= 16) return true
  }
  if ((aSmall || bSmall) && xGap <= 14 && yGap <= 14) return true
  return false
}
const mergeRegionCandidates = (
  initial: RegionCandidate[],
  imageWidth: number,
  imageHeight: number
) => {
  let candidates = [...initial]
  let changed = true
  while (changed) {
    changed = false
    outer: for (let i = 0; i < candidates.length; i += 1) {
      for (let j = i + 1; j < candidates.length; j += 1) {
        const a = candidates[i]
        const b = candidates[j]
        if (!shouldMergeRegionCandidates(a, b)) continue
        const mergedLines = [...a.ordered, ...b.ordered]
        const direction: OcrLineDirection =
          mergedLines.filter((item) => item.direction === 'vertical').length >=
          mergedLines.length / 2
            ? 'vertical'
            : 'horizontal'
        const merged = buildRegionCandidate(mergedLines, direction, imageWidth, imageHeight, i)
        if (!merged) continue
        candidates = candidates.filter((_, index) => index !== i && index !== j)
        candidates.push(merged)
        changed = true
        break outer
      }
    }
  }
  return candidates
}
const mergeOcrLinesToRegions = (
  lines: RawOcrLine[],
  imageWidth: number,
  imageHeight: number
): TranslationOverlayBlock[] => {
  if (!lines.length) return []
  const visited = new Set<number>()
  const clusters: RawOcrLine[][] = []
  for (let index = 0; index < lines.length; index += 1) {
    if (visited.has(index)) continue
    const queue = [index]
    const cluster: RawOcrLine[] = []
    visited.add(index)
    while (queue.length) {
      const currentIndex = queue.shift()!
      const current = lines[currentIndex]
      cluster.push(current)
      for (let nextIndex = 0; nextIndex < lines.length; nextIndex += 1) {
        if (visited.has(nextIndex)) continue
        if (!shouldMergeOcrLines(current, lines[nextIndex])) continue
        visited.add(nextIndex)
        queue.push(nextIndex)
      }
    }
    clusters.push(cluster)
  }
  const initialCandidates = clusters
    .map((cluster, clusterIndex) => {
      const direction: OcrLineDirection =
        cluster.filter((item) => item.direction === 'vertical').length > cluster.length / 2
          ? 'vertical'
          : 'horizontal'
      return buildRegionCandidate(cluster, direction, imageWidth, imageHeight, clusterIndex)
    })
    .filter((item): item is RegionCandidate => Boolean(item))
  const candidates = mergeRegionCandidates(initialCandidates, imageWidth, imageHeight).sort(
    (a, b) => {
      if (a.direction === 'vertical' && b.direction === 'vertical') {
        const xDiff = b.left - a.left
        if (Math.abs(xDiff) > 18) return xDiff
      }
      const yDiff = a.top - b.top
      if (Math.abs(yDiff) > 18) return yDiff
      return a.left - b.left
    }
  )
  return candidates.map((candidate, index) =>
    createOverlayBlock(
      `region-${index + 1}`,
      candidate.sourceText,
      candidate.left,
      candidate.top,
      Math.max(1, candidate.right - candidate.left),
      Math.max(1, candidate.bottom - candidate.top),
      imageWidth,
      imageHeight,
      candidate.confidence,
      candidate.direction,
      candidate.lineCount,
      candidate.writingMode,
      candidate.padding
    )
  )
}
const computeYoudaoInput = (base64: string) =>
  base64.length <= 20 ? base64 : `${base64.slice(0, 10)}${base64.length}${base64.slice(-10)}`
const normalizeOrientation = (value: unknown) =>
  String(value || '')
    .trim()
    .toUpperCase()
const resolveOrientation = (value: string): 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' => {
  if (value.includes('LEFT')) return 'LEFT'
  if (value.includes('RIGHT')) return 'RIGHT'
  if (value.includes('DOWN')) return 'DOWN'
  return 'UP'
}
const remapOrientationPoint = (
  x: number,
  y: number,
  orientation: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT',
  imageWidth: number,
  imageHeight: number
) => {
  switch (orientation) {
    case 'LEFT':
      return {
        x: y,
        y: imageHeight - x
      }
    case 'RIGHT':
      return {
        x: imageWidth - y,
        y: x
      }
    case 'DOWN':
      return {
        x: imageWidth - x,
        y: imageHeight - y
      }
    default:
      return { x, y }
  }
}
const parseBoundingPolygon = (
  value: unknown,
  orientationValue: string,
  imageWidth: number,
  imageHeight: number
) => {
  const points = String(value || '')
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((part) => Number.isFinite(part))
  if (points.length < 8) return null
  const orientation = resolveOrientation(orientationValue)
  const sourceWidth = orientation === 'LEFT' || orientation === 'RIGHT' ? imageHeight : imageWidth
  const sourceHeight = orientation === 'LEFT' || orientation === 'RIGHT' ? imageWidth : imageHeight
  const remapped = [] as {
    x: number
    y: number
  }[]
  for (let index = 0; index + 1 < points.length; index += 2) {
    const rawX = clampNumber(points[index], 0, sourceWidth)
    const rawY = clampNumber(points[index + 1], 0, sourceHeight)
    const mapped = remapOrientationPoint(rawX, rawY, orientation, imageWidth, imageHeight)
    remapped.push({
      x: clampNumber(mapped.x, 0, imageWidth),
      y: clampNumber(mapped.y, 0, imageHeight)
    })
  }
  if (!remapped.length) return null
  const xs = remapped.map((point) => point.x)
  const ys = remapped.map((point) => point.y)
  const left = clampNumber(Math.min(...xs), 0, imageWidth)
  const top = clampNumber(Math.min(...ys), 0, imageHeight)
  const right = clampNumber(Math.max(...xs), 0, imageWidth)
  const bottom = clampNumber(Math.max(...ys), 0, imageHeight)
  return {
    left,
    top,
    width: Math.max(1, right - left),
    height: Math.max(1, bottom - top)
  }
}
const buildYoudaoRequestBody = (provider: OcrProviderConfig, base64: string, langType?: string) => {
  const appId = trimString(provider.appId)
  const appSecret = trimString(provider.appSecret)
  const salt = randomUUID()
  const curtime = String(Math.floor(Date.now() / 1000))
  const endpoint = trimString(provider.endpoint) || YOUDAO_DEFAULT_ENDPOINT
  const resolvedLangType = langType || trimString(provider.langType) || YOUDAO_DEFAULT_LANG_TYPE
  const detectType = trimString(provider.detectType) || YOUDAO_DEFAULT_DETECT_TYPE
  const imageType = trimString(provider.imageType) || YOUDAO_DEFAULT_IMAGE_TYPE
  const angle = trimString(provider.angle) || YOUDAO_DEFAULT_ANGLE
  const column = trimString(provider.column) || YOUDAO_DEFAULT_COLUMN
  const rotate = trimString(provider.rotate) || YOUDAO_DEFAULT_ROTATE
  const sign = createHash('sha256')
    .update(`${appId}${computeYoudaoInput(base64)}${salt}${curtime}${appSecret}`)
    .digest('hex')
  const body = new URLSearchParams()
  body.set('img', base64)
  body.set('langType', resolvedLangType)
  body.set('detectType', detectType)
  body.set('imageType', imageType)
  body.set('appKey', appId)
  body.set('salt', salt)
  body.set('docType', YOUDAO_DEFAULT_DOC_TYPE)
  body.set('signType', YOUDAO_DEFAULT_SIGN_TYPE)
  body.set('curtime', curtime)
  body.set('sign', sign)
  body.set('angle', angle)
  body.set('column', column)
  body.set('rotate', rotate)
  return {
    endpoint,
    body
  }
}
const parseBoundingBox = (
  value: unknown,
  orientation: string,
  imageWidth: number,
  imageHeight: number
) => parseBoundingPolygon(value, orientation, imageWidth, imageHeight)
const parseYoudaoOcrPayload = (
  payload: any,
  processed: {
    width: number
    height: number
  }
): TranslationOverlayBlock[] => {
  const rawLines: RawOcrLine[] = []
  const orientation = normalizeOrientation(payload?.Result?.orientation)
  const regions = Array.isArray(payload?.Result?.regions) ? payload.Result.regions : []
  for (const region of regions) {
    const regionDir = trimString(region?.dir)
    const lines = Array.isArray(region?.lines) ? region.lines : []
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      const line = lines[lineIndex]
      const text = trimString(line?.text)
      if (!text) continue
      const rect =
        parseBoundingBox(line?.boundingBox, orientation, processed.width, processed.height) ||
        parseBoundingBox(region?.boundingBox, orientation, processed.width, processed.height)
      if (!rect) continue
      rawLines.push(
        createRawOcrLine(
          `line-${rawLines.length + 1}`,
          text,
          rect.left,
          rect.top,
          rect.width,
          rect.height,
          Number.isFinite(Number(line?.score)) ? Number(line.score) : undefined,
          trimString(line?.dir) || regionDir
        )
      )
    }
  }
  const blocks = mergeOcrLinesToRegions(rawLines, processed.width, processed.height)
  if (blocks.length) return blocks
  const fallbackText = regions
    .flatMap((region: any) =>
      Array.isArray(region?.lines)
        ? region.lines.map((line: any) => trimString(line?.text)).filter(Boolean)
        : []
    )
    .join('\n')
    .trim()
  if (fallbackText) {
    return [
      createOverlayBlock(
        'region-1',
        fallbackText,
        0,
        0,
        processed.width,
        Math.min(processed.height, 180),
        processed.width,
        processed.height,
        undefined,
        'horizontal',
        fallbackText.split(/\n+/).length,
        'horizontal-tb',
        { top: 0.12, right: 0.12, bottom: 0.12, left: 0.12 }
      )
    ]
  }
  return []
}
const callYoudaoOcr = async (
  provider: OcrProviderConfig,
  processed: ProcessedOcrImage
): Promise<CachedOcrPage> => {
  const imageHash = hashBuffer(processed.buffer)
  const base64 = processed.buffer.toString('base64')
  const { endpoint, body } = buildYoudaoRequestBody(provider, base64)
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body,
    signal: AbortSignal.timeout(20000)
  })
  if (!response.ok) {
    const message = await response.text().catch(() => '')
    throw new Error(`有道OCR请求失败(${response.status}):${message || '服务端未返回更多信息'}`)
  }
  const payload = await response.json()
  if (String(payload?.errorCode || '') !== '0') {
    const code = String(payload?.errorCode || 'unknown')
    const message =
      trimString(payload?.msg) || trimString(payload?.errorMsg) || trimString(payload?.message)
    throw new Error(`有道OCR处理失败(${code}):${message || '请检查应用ID,应用密钥,服务实例和余额'}`)
  }
  const blocks = parseYoudaoOcrPayload(payload, processed)
  return {
    blocks,
    imageHash,
    createdAt: Date.now()
  }
}
const execLocalPaddleOcr = async (commandPath: string, args: string[]): Promise<{ stdout: string; stderr: string }> =>
  new Promise((resolve, reject) => {
    execFile(
      commandPath,
      args,
      {
        windowsHide: true,
        timeout: 120000,
        maxBuffer: 32 * 1024 * 1024,
        env: {
          ...process.env,
          PYTHONIOENCODING: 'utf-8',
          PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK: 'True'
        }
      },
      (error, stdout, stderr) => {
        if (error) {
          const message = [stderr, stdout, error.message].map((item) => trimString(item)).filter(Boolean).join('\n')
          reject(new Error(message || 'PaddleOCR本地进程执行失败'))
          return
        }
        resolve({ stdout, stderr })
      }
    )
  })
const extractLocalPaddleJson = (stdout: string) => {
  const start = stdout.indexOf(LOCAL_PADDLE_OCR_JSON_START)
  const end = stdout.indexOf(LOCAL_PADDLE_OCR_JSON_END)
  if (start < 0 || end < 0 || end <= start) {
    throw new Error('PaddleOCR本地执行未返回可解析的JSON结果')
  }
  const jsonText = stdout.slice(start + LOCAL_PADDLE_OCR_JSON_START.length, end).trim()
  const parsed = tryParseJson(jsonText)
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('PaddleOCR本地结果解析失败')
  }
  return parsed as any
}
const callLocalPaddleOcr = async (
  provider: OcrProviderConfig,
  processed: ProcessedOcrImage
): Promise<CachedOcrPage> => {
  const commandPath = trimString(provider.commandPath)
  if (!commandPath) throw new Error('请先填写PaddleOCR本地Python命令路径')
  const helperPath = getLocalPaddleOcrHelperPath()
  if (!(await fs.pathExists(helperPath))) {
    throw new Error(`未找到PaddleOCR本地脚本:${helperPath}`)
  }
  const tempDir = join(app.getPath('temp'), 'mangaflow-paddleocr')
  await fs.ensureDir(tempDir)
  const tempImagePath = join(tempDir, `${randomUUID()}.jpg`)
  try {
    await fs.writeFile(tempImagePath, processed.buffer)
    const { stdout } = await execLocalPaddleOcr(commandPath, [
      helperPath,
      tempImagePath,
      '--lang',
      normalizeLocalPaddleLang(provider.model),
      '--device',
      LOCAL_PADDLE_OCR_DEFAULT_DEVICE,
      '--ocr-version',
      LOCAL_PADDLE_OCR_VERSION,
      '--use-textline-orientation',
      String(LOCAL_PADDLE_OCR_USE_TEXTLINE_ORIENTATION)
    ])
    const payload = extractLocalPaddleJson(stdout)
    const items = Array.isArray(payload?.items) ? payload.items : []
    const rawLines: RawOcrLine[] = []
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index]
      const text = trimString(item?.text)
      if (!text) continue
      const bbox = item?.bbox
      const left = Number(bbox?.left)
      const top = Number(bbox?.top)
      const width = Number(bbox?.width)
      const height = Number(bbox?.height)
      if (![left, top, width, height].every((value) => Number.isFinite(value))) continue
      rawLines.push(
        createRawOcrLine(
          `line-${rawLines.length + 1}`,
          text,
          clampNumber(left, 0, processed.width),
          clampNumber(top, 0, processed.height),
          Math.max(1, Math.min(width, processed.width)),
          Math.max(1, Math.min(height, processed.height)),
          Number.isFinite(Number(item?.score)) ? Number(item.score) : undefined,
          height >= width * 1.35 ? 'vertical' : 'horizontal'
        )
      )
    }
    return {
      blocks: mergeOcrLinesToRegions(rawLines, processed.width, processed.height),
      imageHash: hashBuffer(processed.buffer),
      createdAt: Date.now()
    }
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'PaddleOCR本地识别失败')
  } finally {
    await fs.remove(tempImagePath).catch(() => undefined)
  }
}
const getOrCreateOcrResult = async (
  provider: OcrProviderConfig,
  imagePath: string,
  ocrDir: string
): Promise<{
  cacheKey: string
  result: CachedOcrPage
  fromCache: boolean
}> => {
  await fs.ensureDir(ocrDir)
  const processed = await preprocessImageForOcr(imagePath)
  const imageHash = hashBuffer(processed.buffer)
  const cacheKey = buildOcrCacheKey(provider, imageHash)
  const cacheFile = join(ocrDir, `${cacheKey}.json`)
  if (await fs.pathExists(cacheFile)) {
    const cached = await fs.readJson(cacheFile).catch(() => null)
    if (cached?.blocks && Array.isArray(cached.blocks)) {
      return {
        cacheKey,
        fromCache: true,
        result: {
          blocks: cached.blocks,
          imageHash: String(cached.imageHash || imageHash),
          createdAt: Number(cached.createdAt || Date.now())
        }
      }
    }
  }
  const fresh =
    provider.id === LOCAL_PADDLE_OCR_PROVIDER_ID
      ? await callLocalPaddleOcr(provider, processed)
      : await callYoudaoOcr(provider, processed)
  await ensureCacheFile(cacheFile)
  await fs.writeJson(cacheFile, fresh, { spaces: 2 })
  return { cacheKey, result: fresh, fromCache: false }
}
const extractJsonPayload = (text: string): any | null => {
  const trimmed = text.trim()
  const direct = tryParseJson(trimmed)
  if (direct) return direct
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced?.[1]) {
    const parsed = tryParseJson(fenced[1])
    if (parsed) return parsed
  }
  const firstBrace = trimmed.indexOf('{')
  const lastBrace = trimmed.lastIndexOf('}')
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const parsed = tryParseJson(trimmed.slice(firstBrace, lastBrace + 1))
    if (parsed) return parsed
  }
  const firstBracket = trimmed.indexOf('[')
  const lastBracket = trimmed.lastIndexOf(']')
  if (firstBracket >= 0 && lastBracket > firstBracket) {
    const parsed = tryParseJson(trimmed.slice(firstBracket, lastBracket + 1))
    if (parsed) return parsed
  }
  return null
}
const tryParseJson = (text: string): any | null => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}
const normalizeBlockTranslationMap = (payload: any): Record<string, string> => {
  const map: Record<string, string> = {}
  const items = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.blocks)
      ? payload.blocks
      : Array.isArray(payload?.translations)
        ? payload.translations
        : []
  if (items.length) {
    for (const item of items) {
      const id = String(item?.id || '').trim()
      const text = String(item?.translatedText || item?.text || '').trim()
      if (id && text) map[id] = text
    }
    return map
  }
  if (payload && typeof payload === 'object') {
    for (const [id, value] of Object.entries(payload)) {
      if (typeof value === 'string' && id.trim()) map[id.trim()] = value.trim()
    }
  }
  return map
}
const translateBlocksWithLlm = async (
  provider: LlmProviderConfig,
  targetLang: string,
  context: {
    mangaName?: string
    chapterName?: string
    page: number
  },
  blocks: TranslationOverlayBlock[]
): Promise<TranslationOverlayBlock[]> => {
  if (!blocks.length) return []
  const response = await fetch(`${trimTrailingSlash(provider.baseUrl)}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey?.trim() || ''}`
    },
    body: JSON.stringify({
      model: provider.model,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'You translate manga OCR text. Keep names and tone natural. Return JSON only, no markdown, no explanation.'
        },
        {
          role: 'user',
          content: JSON.stringify(
            {
              instruction: `Translate every region into ${targetLang}. Keep each region concise enough to fit inside the original manga text area, preserve tone, and do not add explanations. Return {"blocks":[{"id":"...","translatedText":"..."}]}.`,
              pageContext: {
                mangaName: context.mangaName || '',
                chapterName: context.chapterName || '',
                page: context.page
              },
              blocks: blocks.map((block) => ({
                id: block.id,
                text: block.sourceText,
                sourceDirection: block.sourceDirection || 'horizontal',
                lineCount: block.lineCount || 1
              }))
            },
            null,
            2
          )
        }
      ]
    }),
    signal: AbortSignal.timeout(Math.max(5000, provider.timeoutMs || 30000))
  })
  if (!response.ok) {
    const message = await response.text().catch(() => '')
    throw new Error(`整页翻译失败(${response.status}):${message || '服务端未返回更多信息'}`)
  }
  const payload = await response.json()
  const text = extractMessageText(payload)
  const parsed = extractJsonPayload(text)
  const map = normalizeBlockTranslationMap(parsed)
  if (Object.keys(map).length) {
    return blocks.map((block) => ({
      ...block,
      translatedText: map[block.id] || block.sourceText
    }))
  }
  const translatedBlocks: TranslationOverlayBlock[] = []
  for (const block of blocks) {
    const translatedText = await callOpenAiCompatibleTranslate(provider, {
      text: block.sourceText,
      to: targetLang,
      from: 'ja'
    })
    translatedBlocks.push({
      ...block,
      translatedText
    })
  }
  return translatedBlocks
}
const createOcrProbeImage = async () => {
  const svg = Buffer.from(`
    <svg width="360" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#ffffff"/>
      <text x="20" y="70" font-size="36" fill="#111111" font-family="Arial, sans-serif">OCR test 123</text>
    </svg>
  `)
  return sharp(svg).png().toBuffer()
}
export const getTranslationSettings = async (): Promise<TranslationSettings> => {
  const settings = await getAppSettings()
  return applyAutomaticProviderSelection(normalizeTranslationSettings(settings.translation))
}
export const updateTranslationSettings = async (
  patch: Partial<TranslationSettings>
): Promise<TranslationSettings> => {
  const current = await getTranslationSettings()
  const next = applyAutomaticProviderSelection(
    normalizeTranslationSettings({
      ...current,
      ...patch,
      cache: {
        ...current.cache,
        ...(patch.cache ?? {})
      }
    })
  )
  const updated = await updateAppSettings({ translation: next })
  return applyAutomaticProviderSelection(normalizeTranslationSettings(updated.translation))
}
export const listTranslationProviderHealth = async (): Promise<TranslationProviderHealth[]> => {
  const settings = await getTranslationSettings()
  const ocr = settings.ocrProviders.map((item) => buildProviderHealth(item, 'ocr'))
  const llm = settings.llmProviders.map((item) => buildProviderHealth(item, 'llm'))
  return [...ocr, ...llm].sort((a, b) => a.priority - b.priority)
}
export const getTranslationCacheStats = async (): Promise<TranslationCacheStats> => {
  const settings = await getTranslationSettings()
  const dirs = resolveCacheDirs(settings)
  return getCacheStatsByDirs(dirs.ocrDir, dirs.translationDir)
}
export const clearTranslationCache = async (
  target: TranslationClearCacheTarget
): Promise<TranslationCacheStats> => {
  const settings = await getTranslationSettings()
  const dirs = resolveCacheDirs(settings)
  await clearCacheByDirs(target, dirs.ocrDir, dirs.translationDir)
  return getCacheStatsByDirs(dirs.ocrDir, dirs.translationDir)
}
export const testTranslationProvider = async (
  kind: TranslationProviderKind,
  providerId: string
): Promise<TranslationProviderTestResult> => {
  const settings = await getTranslationSettings()
  const startedAt = Date.now()
  if (kind === 'llm') {
    const provider = settings.llmProviders.find((item) => item.id === providerId)
    if (!provider) return { ok: false, message: '未找到对应的LLM提供器' }
    if (!provider.enabled) return { ok: false, message: '该LLM提供器未启用' }
    if (!isConfiguredLlmProvider(provider)) {
      return { ok: false, message: '缺少Base URL,模型名或API Key' }
    }
    try {
      const response = await fetch(`${trimTrailingSlash(provider.baseUrl)}/models`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${provider.apiKey?.trim() || ''}`
        },
        signal: AbortSignal.timeout(Math.min(provider.timeoutMs || 30000, 10000))
      })
      if (!response.ok) {
        const message = await response.text().catch(() => '')
        return {
          ok: false,
          message: `连通性测试失败(${response.status}):${message || '服务端未返回更多信息'}`,
          latencyMs: Date.now() - startedAt
        }
      }
      return {
        ok: true,
        message: 'LLM提供器可连通',
        latencyMs: Date.now() - startedAt
      }
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : 'LLM提供器测试失败',
        latencyMs: Date.now() - startedAt
      }
    }
  }
  const provider = settings.ocrProviders.find((item) => item.id === providerId)
  if (!provider) return { ok: false, message: '未找到对应的OCR提供器' }
  if (!provider.enabled) return { ok: false, message: '该OCR提供器未启用' }
  if (provider.category === 'local') {
    if (!provider.commandPath?.trim()) {
      return { ok: false, message: '请先填写PaddleOCR本地Python命令路径' }
    }
    const exists = await fs.pathExists(provider.commandPath)
    if (!exists) {
      return { ok: false, message: 'PaddleOCR本地Python命令路径不存在', latencyMs: Date.now() - startedAt }
    }
    const helperPath = getLocalPaddleOcrHelperPath()
    if (!(await fs.pathExists(helperPath))) {
      return { ok: false, message: `未找到PaddleOCR本地脚本:${helperPath}`, latencyMs: Date.now() - startedAt }
    }
    try {
      const probe = await createOcrProbeImage()
      const tempDir = join(app.getPath('temp'), 'mangaflow-paddleocr-test')
      await fs.ensureDir(tempDir)
      const tempImagePath = join(tempDir, `${randomUUID()}.png`)
      try {
        await fs.writeFile(tempImagePath, probe)
        const processed = await preprocessImageForOcr(tempImagePath)
        const result = await callLocalPaddleOcr(provider, processed)
        return {
          ok: result.blocks.length > 0,
          message: result.blocks.length > 0 ? 'PaddleOCR本地识别可用' : 'PaddleOCR本地识别已运行,但未识别到测试文字',
          latencyMs: Date.now() - startedAt
        }
      } finally {
        await fs.remove(tempImagePath).catch(() => undefined)
      }
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : 'PaddleOCR本地测试失败',
        latencyMs: Date.now() - startedAt
      }
    }
  }
  if (provider.id === 'youdao-ocr') {
    if (!isConfiguredYoudaoProvider(provider)) {
      return { ok: false, message: '请先填写有道OCR的应用ID,应用密钥和接口地址' }
    }
    try {
      const probe = await createOcrProbeImage()
      const base64 = probe.toString('base64')
      const { endpoint, body } = buildYoudaoRequestBody(provider, base64, 'en')
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body,
        signal: AbortSignal.timeout(15000)
      })
      if (!response.ok) {
        const message = await response.text().catch(() => '')
        return {
          ok: false,
          message: `有道OCR连通性测试失败(${response.status}):${message || '服务端未返回更多信息'}`,
          latencyMs: Date.now() - startedAt
        }
      }
      const payload = await response.json().catch(() => null)
      if (String(payload?.errorCode || '') !== '0') {
        const code = String(payload?.errorCode || 'unknown')
        const message =
          trimString(payload?.msg) || trimString(payload?.errorMsg) || trimString(payload?.message)
        return {
          ok: false,
          message: `有道OCR测试失败(${code}):${message || '请检查应用ID,应用密钥,服务实例和余额'}`,
          latencyMs: Date.now() - startedAt
        }
      }
      return {
        ok: true,
        message: '有道OCR可连通',
        latencyMs: Date.now() - startedAt
      }
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : '有道OCR测试失败',
        latencyMs: Date.now() - startedAt
      }
    }
  }
  if (!provider.endpoint?.trim()) {
    return { ok: false, message: '请先填写在线OCR接口地址' }
  }
  try {
    const response = await fetch(provider.endpoint, {
      method: 'GET',
      headers: provider.apiKey?.trim()
        ? { Authorization: `Bearer ${provider.apiKey.trim()}` }
        : undefined,
      signal: AbortSignal.timeout(10000)
    })
    return {
      ok: response.ok,
      message: response.ok ? '在线OCR接口可连通' : `在线OCR接口返回${response.status}`,
      latencyMs: Date.now() - startedAt
    }
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : '在线OCR接口测试失败',
      latencyMs: Date.now() - startedAt
    }
  }
}
export const openTranslationWorkbench = async (
  parentWindow: BrowserWindow | null
): Promise<boolean> => {
  await openTranslationWorkbenchWindow(parentWindow)
  return true
}
export const closeTranslationWorkbench = (): boolean => closeTranslationWorkbenchWindow()
export const closeTranslationWorkbenchBySender = (webContents: WebContents): boolean => {
  return closeWindowByWebContents(webContents)
}
export const translateWithActiveLlm = async (req: TranslateReq): Promise<TranslateRes> => {
  const settings = await getTranslationSettings()
  const dirs = resolveCacheDirs(settings)
  await fs.ensureDir(dirs.translationDir)
  const providers = getRunnableLlmProviders(settings)
  if (!providers.length) {
    const hasEnabledProvider = settings.llmProviders.some((item) => item.enabled)
    throw new Error(
      hasEnabledProvider
        ? '未找到已启用且配置完整的LLM提供器,请补充Base URL,模型名和API Key'
        : '未启用可用的LLM提供器,请先在智能翻译工作台完成配置'
    )
  }
  const attempts: Array<{ providerName: string; reason: string }> = []
  for (const provider of providers) {
    try {
      const cacheKey = buildTranslationCacheKey(provider, req)
      const cacheFile = join(dirs.translationDir, `${cacheKey}.json`)
      if (await fs.pathExists(cacheFile)) {
        const cached = await fs.readJson(cacheFile).catch(() => null)
        if (cached?.text) {
          return {
            text: String(cached.text),
            provider: provider.name
          }
        }
      }
      const text = await callOpenAiCompatibleTranslate(provider, req)
      await ensureCacheFile(cacheFile)
      await fs.writeJson(
        cacheFile,
        {
          providerId: provider.id,
          model: provider.model,
          from: req.from || 'auto',
          to: req.to,
          text,
          createdAt: Date.now()
        },
        { spaces: 2 }
      )
      return {
        text,
        provider: provider.name
      }
    } catch (error) {
      attempts.push({
        providerName: provider.name,
        reason: error instanceof Error ? error.message : '请求失败'
      })
    }
  }
  throw new Error(buildProviderFailureMessage('LLM', attempts))
}
export const translatePageWithActiveProviders = async (
  req: TranslationPageRequest
): Promise<TranslationPageResult> => {
  const settings = await getTranslationSettings()
  const targetLang = req.targetLang?.trim() || settings.targetLang
  const dirs = resolveCacheDirs(settings)
  await fs.ensureDir(dirs.ocrDir)
  await fs.ensureDir(dirs.translationDir)

  const ocrProviders = getRunnableOcrProviders(settings)
  if (!ocrProviders.length) {
    const hasEnabledProvider = settings.ocrProviders.some((item) => item.enabled)
    throw new Error(
      hasEnabledProvider
        ? '未找到已启用且配置完整的OCR提供器,请先补充本地OCR路径或在线OCR的接口配置'
        : '未启用可用的OCR提供器,请先在智能翻译工作台中启用OCR'
    )
  }

  const ocrAttempts: Array<{ providerName: string; reason: string }> = []
  let ocrProvider: OcrProviderConfig | null = null
  let ocrCacheKey = ''
  let ocrResult: CachedOcrPage | null = null
  let ocrFromCache = false

  for (const provider of ocrProviders) {
    try {
      const result = await getOrCreateOcrResult(provider, req.imagePath, dirs.ocrDir)
      ocrProvider = provider
      ocrCacheKey = result.cacheKey
      ocrResult = result.result
      ocrFromCache = result.fromCache
      break
    } catch (error) {
      ocrAttempts.push({
        providerName: provider.name,
        reason: error instanceof Error ? error.message : '识别失败'
      })
    }
  }

  if (!ocrProvider || !ocrResult) {
    throw new Error(buildProviderFailureMessage('OCR', ocrAttempts))
  }

  const baseBlocks = (ocrResult.blocks || []).map((block) => ({
    ...block,
    translatedText: block.sourceText
  }))
  const llmProviders = getRunnableLlmProviders(settings)
  if (!llmProviders.length) {
    return {
      page: req.page,
      imagePath: req.imagePath,
      targetLang,
      mode: 'ocr-only',
      fromCache: ocrFromCache,
      ocrProvider: ocrProvider.name,
      llmProvider: null,
      blocks: baseBlocks
    }
  }

  const llmAttempts: Array<{ providerName: string; reason: string }> = []
  for (const llmProvider of llmProviders) {
    try {
      const pageCacheKey = buildPageTranslationCacheKey(ocrCacheKey, llmProvider, targetLang)
      const pageCacheFile = join(dirs.translationDir, `${pageCacheKey}.json`)
      if (await fs.pathExists(pageCacheFile)) {
        const cached = await fs.readJson(pageCacheFile).catch(() => null)
        if (cached?.blocks && Array.isArray(cached.blocks)) {
          return {
            page: req.page,
            imagePath: req.imagePath,
            targetLang,
            mode: 'ocr+llm',
            fromCache: true,
            ocrProvider: ocrProvider.name,
            llmProvider: llmProvider.name,
            blocks: cached.blocks
          }
        }
      }
      const translatedBlocks = await translateBlocksWithLlm(
        llmProvider,
        targetLang,
        {
          mangaName: req.mangaName,
          chapterName: req.chapterName,
          page: req.page
        },
        baseBlocks
      )
      await ensureCacheFile(pageCacheFile)
      await fs.writeJson(
        pageCacheFile,
        {
          page: req.page,
          imagePath: req.imagePath,
          targetLang,
          mode: 'ocr+llm',
          ocrProvider: ocrProvider.name,
          llmProvider: llmProvider.name,
          blocks: translatedBlocks,
          createdAt: Date.now()
        },
        { spaces: 2 }
      )
      return {
        page: req.page,
        imagePath: req.imagePath,
        targetLang,
        mode: 'ocr+llm',
        fromCache: false,
        ocrProvider: ocrProvider.name,
        llmProvider: llmProvider.name,
        blocks: translatedBlocks
      }
    } catch (error) {
      llmAttempts.push({
        providerName: llmProvider.name,
        reason: error instanceof Error ? error.message : '翻译失败'
      })
    }
  }

  throw new Error(buildProviderFailureMessage('LLM', llmAttempts))
}