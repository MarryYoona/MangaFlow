import { app, webContents } from 'electron'
import fs from 'fs-extra'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import vm from 'node:vm'
import type {
  DownloadChapterResult,
  SearchCapturedRequestHeaders,
  SearchPageSnapshot,
  SearchSession,
  SearchCapturedRestoreMap
} from '../../../shared/types/search'
import { loadConfig } from '../../infra/runtime/appConfigStore'
import {
  loadSearchRuntimeFromFile,
  matchScriptByUrl,
  type SearchRuntimeApi
} from '../../infra/execution/sandbox'

type SessionData = {
  sessionId: string
  scriptId: string
  scriptFilePath: string
  url: string
  runtime: SearchRuntimeApi
  webContentsId?: number
  capturedRequestHeaders?: SearchCapturedRequestHeaders
  capturedScrambleSeed?: string
  capturedRestoreMap?: SearchCapturedRestoreMap
}

const sessions = new Map<string, SessionData>()

async function readScriptMetaMatch(filePath?: string): Promise<string[]> {
  if (!filePath) return []

  try {
    const code = await fs.readFile(filePath, 'utf-8')
    const moduleObj = { exports: {} as any }
    const context = vm.createContext({
      module: moduleObj,
      exports: moduleObj.exports,
      require: () => ({}),
      console: { log: () => {}, warn: () => {}, error: () => {} }
    })

    const wrapped = `(function(){${code}\n;return module.exports;})()`
    const exported = vm.runInContext(wrapped, context, {
      timeout: 3000,
      filename: filePath
    })

    const match = exported?.meta?.match
    if (Array.isArray(match)) return match.map((x: any) => String(x))
    return []
  } catch {
    return []
  }
}

function sanitizeFolderName(name: string): string {
  return String(name || '')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
}

function toSiteFolderName(scriptId: string): string {
  const raw = String(scriptId || '').trim().toLowerCase()
  const noWww = raw.replace(/^www\./, '')
  const noCom = noWww.replace(/\.com$/i, '')
  const cleaned = sanitizeFolderName(noCom).replace(/\./g, '')
  return (cleaned || 'SITE').toUpperCase()
}

function getBoundWebContents(s: SessionData) {
  if (!s.webContentsId) return null
  const wc = webContents.fromId(s.webContentsId)
  if (!wc || wc.isDestroyed()) return null
  return wc
}

function getSessionEffectiveUrl(s: SessionData): string {
  const wc = getBoundWebContents(s)
  const liveUrl = wc?.getURL?.() || ''
  return (liveUrl || s.url || '').trim()
}

function normalizeCapturedHeaders(
  payload: SearchCapturedRequestHeaders
): SearchCapturedRequestHeaders {
  const headers: Record<string, string> = {}

  for (const [k, v] of Object.entries(payload?.headers || {})) {
    const key = String(k || '').trim().toLowerCase()
    if (!key) continue
    headers[key] = String(v ?? '')
  }

  return {
    requestUrl: String(payload?.requestUrl || ''),
    method: String(payload?.method || 'GET').toUpperCase(),
    headers,
    capturedAt: Number(payload?.capturedAt || Date.now())
  }
}

function normalizeCapturedRestoreMap(
  payload: SearchCapturedRestoreMap
): SearchCapturedRestoreMap {
  const outMap: Record<string, [number, number]> = {}

  for (const [k, v] of Object.entries(payload?.map || {})) {
    if (!Array.isArray(v) || v.length < 2) continue
    const r = Number(v[0] || 0)
    const c = Number(v[1] || 0)
    if (!r || !c) continue
    outMap[String(k)] = [r, c]
  }

  return {
    requestUrl: String(payload?.requestUrl || ''),
    episodeId: String(payload?.episodeId || ''),
    titleId: String(payload?.titleId || ''),
    seed: String(payload?.seed || ''),
    rows: Number(payload?.rows || 4),
    cols: Number(payload?.cols || 4),
    map: outMap,
    capturedAt: Number(payload?.capturedAt || Date.now())
  }
}

function normalizeHeaderRecord(input?: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}

  for (const [k, v] of Object.entries(input || {})) {
    const key = String(k || '').trim().toLowerCase()
    if (!key) continue
    out[key] = String(v ?? '')
  }

  return out
}

async function fetchBinaryByBoundSession(
  s: SessionData,
  url: string,
  options?: {
    method?: string
    headers?: Record<string, string>
    timeoutMs?: number
  }
): Promise<Buffer> {
  const wc = getBoundWebContents(s)
  if (!wc) {
    throw new Error('当前workspace未绑定可用WebView')
  }

  const targetUrl = String(url || '').trim()
  if (!targetUrl) {
    throw new Error('下载URL为空')
  }

  const controller = new AbortController()
  const timeoutMs = Math.max(1000, Number(options?.timeoutMs || 20000))
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await wc.session.fetch(targetUrl, {
      method: String(options?.method || 'GET').toUpperCase(),
      headers: normalizeHeaderRecord(options?.headers),
      credentials: 'include',
      cache: 'no-store',
      signal: controller.signal
    })

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`)
    }

    return Buffer.from(await res.arrayBuffer())
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      throw new Error('fetch timeout')
    }
    throw e
  } finally {
    clearTimeout(timer)
  }
}

export const openSearchSession = async (url: string): Promise<SearchSession> => {
  const conf = await loadConfig()
  const candidates = conf.scripts.filter((s) => s.enabled && s.filePath)

  const normalized = await Promise.all(
    candidates.map(async (s) => {
      const cfgMatch = Array.isArray((s as any).match) ? (s as any).match : []
      const fileMatch = cfgMatch.length ? [] : await readScriptMetaMatch((s as any).filePath)
      return { ...s, match: cfgMatch.length ? cfgMatch : fileMatch }
    })
  )

  const matchedList = normalized.filter((s) => matchScriptByUrl(s as any, url))
  const matched = matchedList[0]

  if (!matched) {
    throw new Error('没有可用脚本匹配当前站点')
  }

  const runtime = await loadSearchRuntimeFromFile(matched.filePath)
  const can = await runtime.canHandle(url)

  if (!can) {
    throw new Error('脚本声明不支持当前URL')
  }

  const metaScriptId =
    (runtime as any)?.meta?.id && String((runtime as any).meta.id).trim()
      ? String((runtime as any).meta.id).trim()
      : ''

  const finalScriptId = metaScriptId || matched.id
  const sessionId = `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  sessions.set(sessionId, {
    sessionId,
    scriptId: finalScriptId,
    scriptFilePath: matched.filePath,
    url,
    runtime
  })

  return {
    sessionId,
    scriptId: finalScriptId
  }
}

export const closeSearchSession = async (sessionId: string): Promise<boolean> => {
  return sessions.delete(sessionId)
}

export const bindSessionWebContents = async (
  sessionId: string,
  wcId: number
): Promise<boolean> => {
  const s = sessions.get(sessionId)
  if (!s) return false

  const wc = webContents.fromId(wcId)
  if (!wc || wc.isDestroyed()) return false

  s.webContentsId = wcId
  return true
}

export const getSessionPageContext = async (
  sessionId: string
): Promise<SearchPageSnapshot | null> => {
  const s = sessions.get(sessionId)
  if (!s || !s.webContentsId) return null

  const wc = webContents.fromId(s.webContentsId)
  if (!wc || wc.isDestroyed()) return null

  const result = await wc.executeJavaScript(
    `(() => ({
      href: location.href,
      title: document.title,
      userAgent: navigator.userAgent,
      cookie: document.cookie || ''
    }))()`,
    true
  )

  return result as SearchPageSnapshot
}

export const getSearchWebviewPreloadURL = async (): Promise<string> => {
  const candidates = [
    path.join(__dirname, '../../../preload/webview.js'),
    path.join(__dirname, '../../preload/webview.js'),
    path.join(process.cwd(), 'out/preload/webview.js'),
    path.join(process.cwd(), 'dist/preload/webview.js'),
    path.join(process.cwd(), 'dist-electron/preload/webview.js'),
    path.join(process.cwd(), 'preload/webview.js')
  ]

  for (const file of candidates) {
    const exists = await fs.pathExists(file)
    if (exists) {
      return pathToFileURL(file).toString()
    }
  }

  throw new Error('未找到webview preload文件')
}

export const setSessionCapturedRequestHeaders = async (
  sessionId: string,
  payload: SearchCapturedRequestHeaders
): Promise<boolean> => {
  const s = sessions.get(sessionId)
  if (!s) return false

  const normalized = normalizeCapturedHeaders(payload)
  s.capturedRequestHeaders = normalized
  return true
}

export const setSessionCapturedScrambleSeed = async (
  sessionId: string,
  seed: string
): Promise<boolean> => {
  const s = sessions.get(sessionId)
  if (!s) return false

  const normalized = String(seed || '').trim()
  if (!normalized) return false

  s.capturedScrambleSeed = normalized
  return true
}

export const setSessionCapturedRestoreMap = async (
  sessionId: string,
  payload: SearchCapturedRestoreMap
): Promise<boolean> => {
  const s = sessions.get(sessionId)
  if (!s) return false

  const normalized = normalizeCapturedRestoreMap(payload)
  if (!Object.keys(normalized.map || {}).length) return false

  s.capturedRestoreMap = normalized
  return true
}

export const downloadChapter = async (
  sessionId: string,
  pageUrl: string,
  targetFolder: string,
  saveName?: string
): Promise<DownloadChapterResult> => {
  const s = sessions.get(sessionId)

  if (!s) {
    return {
      ok: false,
      saveDir: '',
      successCount: 0,
      failCount: 1,
      errors: ['workspace不存在']
    }
  }

  try {
    const effectiveUrl = (pageUrl || getSessionEffectiveUrl(s) || '').trim()

    if (!effectiveUrl) {
      return {
        ok: false,
        saveDir: '',
        successCount: 0,
        failCount: 1,
        errors: ['无法获取当前页面URL']
      }
    }

    const wc = getBoundWebContents(s)

    const runtime = await loadSearchRuntimeFromFile(s.scriptFilePath, {
      __mflow_evaluateJavaScript: async (code: string) => {
        if (!wc) {
          throw new Error('当前workspace未绑定可用WebView')
        }
        return await wc.executeJavaScript(String(code), true)
      },
      __mflow_getCapturedRequestHeaders: async () => {
        return s.capturedRequestHeaders || null
      },
      __mflow_getCapturedScrambleSeed: async () => {
        return String(s.capturedScrambleSeed || '')
      },
      __mflow_getCapturedRestoreMap: async () => {
        return s.capturedRestoreMap || null
      },
      __mflow_fetchBinaryBySession: async (
        url: string,
        init?: {
          method?: string
          headers?: Record<string, string>
          timeoutMs?: number
        }
      ) => {
        return await fetchBinaryByBoundSession(s, url, init)
      }
    } as any)

    const baseRoot = (targetFolder || '').trim() || app.getPath('pictures')
    const libraryRoot = path.join(baseRoot, toSiteFolderName(s.scriptId))
    await fs.ensureDir(libraryRoot)

    const chapterFolderName = (saveName || '').trim()
    const result = await runtime.downloadChapter(
      effectiveUrl,
      chapterFolderName,
      libraryRoot
    )

    return result
  } catch (e: any) {
    return {
      ok: false,
      saveDir: '',
      successCount: 0,
      failCount: 1,
      errors: [e?.stack || e?.message || String(e)]
    }
  }
}