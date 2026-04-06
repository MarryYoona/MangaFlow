import { ref } from 'vue'
import type {
  SearchCapturedRequestHeaders,
  SearchPageSnapshot,
  SearchWebviewRuntimeMessage,
  SearchCapturedRestoreMap
} from '../../../../../shared/types/search'
import { settingsService } from '../../settings/services/service'
import type { UseSearchControllerOptions } from '../models'
import { searchService } from '../services/service'
import { suggestNameFromTitle } from '../utils/name'
import { normalizeHttpUrl } from '../utils/url'

export const useSearchController = (options: UseSearchControllerOptions) => {
  const siteUrl = ref('')
  const webviewSrc = ref('')
  const webviewPreloadUrl = ref('')
  const workspaceId = ref('')
  const engineId = ref('')
  const saveName = ref('')
  const libraryPath = ref('')
  const status = ref('ready')

  const loadingInitialize = ref(false)
  const downloading = ref(false)
  const lastCapturedSignature = ref('')
  const lastCapturedSeed = ref('')
  const lastCapturedRestoreSignature = ref('')

  const pendingCapturedHeaders = ref<SearchCapturedRequestHeaders | null>(null)
  const pendingCapturedSeed = ref('')
  const pendingCapturedRestoreMap = ref<SearchCapturedRestoreMap | null>(null)

  const toPlainHeadersRecord = (input: any): Record<string, string> => {
    const out: Record<string, string> = {}
    try {
      for (const [k, v] of Object.entries(input || {})) {
        const key = String(k || '').trim().toLowerCase()
        if (!key) continue
        out[key] = String(v ?? '')
      }
    } catch {}
    return out
  }

  const toPlainCapturedHeaders = (
    input: SearchCapturedRequestHeaders | null | undefined
  ): SearchCapturedRequestHeaders | null => {
    if (!input) return null

    return {
      requestUrl: String(input.requestUrl || ''),
      method: String(input.method || 'GET').toUpperCase(),
      headers: toPlainHeadersRecord(input.headers),
      capturedAt: Number(input.capturedAt || Date.now())
    }
  }

  const toPlainRestoreMap = (
    input: SearchCapturedRestoreMap | null | undefined
  ): SearchCapturedRestoreMap | null => {
    if (!input || typeof input !== 'object') return null

    const outMap: Record<string, [number, number]> = {}

    for (const [k, v] of Object.entries(input.map || {})) {
      if (!Array.isArray(v) || v.length < 2) continue
      const r = Number(v[0] || 0)
      const c = Number(v[1] || 0)
      if (!r || !c) continue
      outMap[String(k)] = [r, c]
    }

    if (!Object.keys(outMap).length) return null

    return {
      requestUrl: String(input.requestUrl || ''),
      episodeId: String(input.episodeId || ''),
      titleId: String(input.titleId || ''),
      seed: String(input.seed || ''),
      rows: Number(input.rows || 4),
      cols: Number(input.cols || 4),
      map: outMap,
      capturedAt: Number(input.capturedAt || Date.now())
    }
  }

  const getEpisodeIdFromUrl = (url: string): string => {
    const m = String(url || '').match(/\/episode\/(\d+)/i)
    return m?.[1] || ''
  }

  const isViewerRequestForCurrentEpisode = (requestUrl: string): boolean => {
    const url = String(requestUrl || '')
    if (!/\/web\/episode\/viewer\b/i.test(url)) return false

    const currentEpisodeId = getEpisodeIdFromUrl(currentPageUrl() || siteUrl.value)
    if (!currentEpisodeId) return true

    return url.includes(`episode_id=${currentEpisodeId}`)
  }

  const shouldShowWebviewDebug = (message: string): boolean => {
    const text = String(message || '').toLowerCase()
    return (
      text.includes('failed') ||
      text.includes('error') ||
      text.includes('timeout') ||
      text.includes('not available')
    )
  }

  const setStatus = (msg: string) => {
    status.value = `[${new Date().toLocaleTimeString()}] ${msg}\n${status.value}`
    options.onAfterLayoutChanged?.()
  }

  const currentPageUrl = (): string => {
    const wv = options.getWebview()
    return (wv?.getURL?.() || webviewSrc.value || '').trim()
  }

  const loadLibraryPath = async () => {
    try {
      const appSettings = await settingsService.getAppSettings()
      libraryPath.value = appSettings.libraryPath || ''
      setStatus(`本地库:${libraryPath.value || 'Pictures'}`)
    } catch (e: any) {
      setStatus(`配置读取失败:${e?.message ?? String(e)}`)
    }
  }

  const loadWebviewPreloadUrl = async () => {
    try {
      webviewPreloadUrl.value = await searchService.getWebviewPreloadURL()
      setStatus('WebView预注入桥已就绪')
    } catch (e: any) {
      setStatus(`WebView预注入桥初始化失败:${e?.message ?? String(e)}`)
    }
  }

  const flushPendingCapturedData = async () => {
    if (!workspaceId.value) return

    try {
      const plainCapturedHeaders = toPlainCapturedHeaders(pendingCapturedHeaders.value)

      if (plainCapturedHeaders) {
        const ok = await searchService.setCapturedRequestHeaders(
          workspaceId.value,
          plainCapturedHeaders
        )
        if (!ok) {
          setStatus('补写动态请求头失败')
        }
      }

      if (pendingCapturedSeed.value) {
        const ok = await searchService.setCapturedScrambleSeed(
          workspaceId.value,
          String(pendingCapturedSeed.value || '')
        )
        if (!ok) {
          setStatus('补写scramble_seed失败')
        }
      }

      const plainRestoreMap = toPlainRestoreMap(pendingCapturedRestoreMap.value)
      if (plainRestoreMap) {
        const ok = await searchService.setCapturedRestoreMap(
          workspaceId.value,
          plainRestoreMap
        )
        if (!ok) {
          setStatus('补写restoreMap失败')
        }
      }
    } catch (e: any) {
      setStatus(`补写缓存数据失败:${e?.message ?? String(e)}`)
    }
  }

  const onGo = async () => {
    const normalized = normalizeHttpUrl(siteUrl.value)
    if (!normalized) {
      setStatus('无效网址校验失败')
      return
    }

    siteUrl.value = normalized
    webviewSrc.value = normalized
    setStatus(`连接中:${normalized}`)
    options.onAfterLayoutChanged?.()
  }

  const onInitializeWorkspace = async () => {
    try {
      loadingInitialize.value = true

      const entry = currentPageUrl() || siteUrl.value.trim()
      if (!entry) throw new Error('需加载页面地址')

      const workspace = await searchService.initializeWorkspace(entry)
      workspaceId.value = workspace.sessionId
      engineId.value = workspace.scriptId
      setStatus(`初始化完成:${workspace.sessionId}`)

      await flushPendingCapturedData()
    } catch (e: any) {
      setStatus(`初始化异常:${e?.message ?? String(e)}`)
    } finally {
      loadingInitialize.value = false
      options.onAfterLayoutChanged?.()
    }
  }

  const onAttachActiveWebview = async () => {
    if (!workspaceId.value) return

    try {
      const wv = options.getWebview()
      const isReady = options.isWebviewReady?.() ?? true

      if (!wv) {
        setStatus('关联失败:WebView不存在')
        return
      }

      if (!isReady) {
        setStatus('关联失败:WebView尚未就绪')
        return
      }

      const wcId = wv?.getWebContentsId?.()

      if (!wcId) {
        setStatus('关联失败:ID获取异常')
        return
      }

      const ok = await searchService.attachActiveWebview(workspaceId.value, wcId)
      setStatus(`关联建立:${ok}`)
    } catch (e: any) {
      setStatus(`关联异常:${e?.message ?? String(e)}`)
    } finally {
      options.onAfterLayoutChanged?.()
    }
  }

  const onCapturePageSnapshotAndSuggestName = async () => {
    if (!workspaceId.value) return

    try {
      const snapshot: SearchPageSnapshot | null =
        await searchService.capturePageSnapshot(workspaceId.value)

      if (!snapshot) {
        setStatus('数据解析失败')
        return
      }

      saveName.value = suggestNameFromTitle(snapshot.title || '')
      setStatus(`解析标题:${saveName.value}`)
    } catch (e: any) {
      setStatus(`读取异常:${e?.message ?? String(e)}`)
    } finally {
      options.onAfterLayoutChanged?.()
    }
  }

  const onWebviewRuntimeMessage = async (payload: SearchWebviewRuntimeMessage | any) => {
    try {
      if (!payload || typeof payload !== 'object') return

      if (payload.type === 'preload-ready') {
        setStatus(`WebView preload已执行:${payload.href || ''}`)
        return
      }

      if (payload.type === 'debug') {
        const message = String(payload.message || '')
        if (shouldShowWebviewDebug(message)) {
          setStatus(
            `WebView异常:${message}${payload.extra ? `|${JSON.stringify(payload.extra)}` : ''}`
          )
        }
        return
      }

      if (payload.type === 'scramble-seed') {
        const seed = String(payload.seed || '').trim()
        if (!seed) return
        if (lastCapturedSeed.value === seed) return

        lastCapturedSeed.value = seed
        pendingCapturedSeed.value = seed
        setStatus('已捕获scramble_seed')

        if (!workspaceId.value) {
          return
        }

        const ok = await searchService.setCapturedScrambleSeed(workspaceId.value, seed)
        if (!ok) {
          setStatus('scramble_seed缓存失败')
        }
        return
      }

      if (payload.type === 'restore-map') {
        const plain = toPlainRestoreMap(payload as SearchCapturedRestoreMap)
        if (!plain) return

        const signature = JSON.stringify({
          episodeId: plain.episodeId,
          titleId: plain.titleId,
          seed: plain.seed,
          map: plain.map
        })

        if (lastCapturedRestoreSignature.value === signature) return
        lastCapturedRestoreSignature.value = signature

        pendingCapturedRestoreMap.value = plain
        setStatus(`已捕获restoreMap(${plain.rows}x${plain.cols})`)

        if (!workspaceId.value) {
          return
        }

        const ok = await searchService.setCapturedRestoreMap(workspaceId.value, plain)
        if (!ok) {
          setStatus('restoreMap缓存失败')
        }
        return
      }

      if (payload.type !== 'request-headers') return

      const requestUrl = String(payload.requestUrl || '')
      const headers = payload.headers || {}
      const hash = String(headers['x-manga-hash'] || '').trim()

      if (!hash) {
        return
      }

      if (!isViewerRequestForCurrentEpisode(requestUrl)) {
        return
      }

      const signature = `${requestUrl}|${hash}`
      if (lastCapturedSignature.value === signature) return
      lastCapturedSignature.value = signature

      setStatus('已捕获viewer请求头')

      const captured: SearchCapturedRequestHeaders = {
        requestUrl,
        method: String(payload.method || 'GET').toUpperCase(),
        headers: toPlainHeadersRecord(headers),
        capturedAt: Number(payload.capturedAt || Date.now())
      }

      pendingCapturedHeaders.value = toPlainCapturedHeaders(captured)

      if (!workspaceId.value) {
        return
      }

      const ok = await searchService.setCapturedRequestHeaders(
        workspaceId.value,
        toPlainCapturedHeaders(captured)!
      )

      if (!ok) {
        setStatus('viewer请求头缓存失败')
      }
    } catch (e: any) {
      setStatus(`处理WebView运行时消息失败:${e?.message ?? String(e)}`)
    }
  }

  const onExtractAndDownload = async () => {
    if (!workspaceId.value) return

    try {
      downloading.value = true

      const pageUrl = currentPageUrl()
      if (!pageUrl) throw new Error('地址异常')

      const result = await searchService.startChapterDownload(
        workspaceId.value,
        pageUrl,
        libraryPath.value,
        saveName.value.trim() || undefined
      )

      const lines = [
        `任务执行${result.ok ? '完成' : '终止'}`,
        `成功:${result.successCount}|失败:${result.failCount}`
      ]

      if (result.saveDir) {
        lines.push(`保存目录:${result.saveDir}`)
      }

      if (Array.isArray(result.errors) && result.errors.length) {
        lines.push('详细信息:')
        lines.push(...result.errors)
      }

      setStatus(lines.join('\n'))
    } catch (e: any) {
      setStatus(`执行异常:${e?.message ?? String(e)}`)
    } finally {
      downloading.value = false
      options.onAfterLayoutChanged?.()
    }
  }

  const onReleaseWorkspace = async () => {
    if (!workspaceId.value) return

    try {
      await searchService.releaseWorkspace(workspaceId.value)
      setStatus('资源已释放')
      workspaceId.value = ''
      engineId.value = ''
      saveName.value = ''
      lastCapturedSignature.value = ''
      lastCapturedSeed.value = ''
      lastCapturedRestoreSignature.value = ''
      pendingCapturedHeaders.value = null
      pendingCapturedSeed.value = ''
      pendingCapturedRestoreMap.value = null
    } catch (e: any) {
      setStatus(`释放异常:${e?.message ?? String(e)}`)
    } finally {
      options.onAfterLayoutChanged?.()
    }
  }

  return {
    siteUrl,
    webviewSrc,
    webviewPreloadUrl,
    workspaceId,
    engineId,
    saveName,
    libraryPath,
    status,
    loadingInitialize,
    downloading,
    loadLibraryPath,
    loadWebviewPreloadUrl,
    onGo,
    onInitializeWorkspace,
    onAttachActiveWebview,
    onCapturePageSnapshotAndSuggestName,
    onExtractAndDownload,
    onReleaseWorkspace,
    onWebviewRuntimeMessage
  }
}