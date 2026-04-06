import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { TranslationPageResult } from '../../translation/models'
import { translationService } from '../../translation/services/service'
import { parseReaderRoute } from '../../../shared/routing'
import { readerService } from '../services/service'
import type { ReaderImage, ReaderPrefs } from '../models'
import { useReaderEngine } from './useReaderEngine'

const deriveChapterName = (chapterPath: string) => {
  if (!chapterPath) return ''
  const idx = Math.max(chapterPath.lastIndexOf('/'), chapterPath.lastIndexOf('\\'))
  return idx >= 0 ? chapterPath.slice(idx + 1) : chapterPath
}

export const useReaderController = () => {
  const route = useRoute()
  const router = useRouter()
  const params = computed(() => parseReaderRoute(route))

  const mangaName = computed(() => params.value.mangaName || '漫画')
  const chapterPath = computed(() => params.value.chapterPath || '')
  const chapterName = computed(() => params.value.chapterName || deriveChapterName(chapterPath.value))

  const errorText = ref('')
  const translationError = ref('')
  const translationBusy = ref(false)
  const currentTranslation = ref<TranslationPageResult | null>(null)
  const engine = useReaderEngine()
  let persistTimer: ReturnType<typeof setTimeout> | null = null
  let translationRequestId = 0

  const currentImage = computed<ReaderImage | null>(() => engine.images.value[engine.currentPage.value - 1] ?? null)
  const currentPageBox = computed(() => engine.pageRenderBoxes.value[engine.currentPage.value] ?? null)

  const loadImages = async () => {
    const p = chapterPath.value.trim()
    if (!p) {
      engine.clearImages()
      errorText.value = '章节路径为空'
      return
    }

    errorText.value = ''
    currentTranslation.value = null
    translationError.value = ''
    try {
      const list = await readerService.getChapterImages(p)
      engine.setImages(Array.isArray(list) ? (list as ReaderImage[]) : [])
    } catch (err) {
      engine.clearImages()
      errorText.value = err instanceof Error ? err.message : '加载失败'
    }
  }

  const applyPrefs = (prefs: ReaderPrefs) => {
    engine.readingMode.value = prefs.readingMode
    engine.pageMode.value = prefs.pageMode
    engine.turnDirection.value = prefs.turnDirection
    engine.zoom.value = prefs.zoom
    engine.alwaysShowUI.value = prefs.alwaysShowUI
    engine.aiTranslate.value = prefs.aiTranslate
  }

  const loadPrefs = async () => {
    try {
      const prefs = await readerService.getPrefs()
      applyPrefs(prefs)
    } catch {
    }
  }

  const schedulePersistPrefs = () => {
    if (persistTimer) clearTimeout(persistTimer)
    persistTimer = setTimeout(async () => {
      try {
        await readerService.setPrefs({
          readingMode: engine.readingMode.value,
          pageMode: engine.pageMode.value,
          turnDirection: engine.turnDirection.value,
          zoom: engine.zoom.value,
          alwaysShowUI: engine.alwaysShowUI.value,
          aiTranslate: engine.aiTranslate.value
        })
      } catch {
      }
    }, 120)
  }

  const runTranslationForCurrentPage = async () => {
    const image = currentImage.value
    if (!engine.aiTranslate.value || !image) {
      currentTranslation.value = null
      translationError.value = ''
      translationBusy.value = false
      return
    }

    const requestId = ++translationRequestId
    translationBusy.value = true
    translationError.value = ''

    try {
      const result = await translationService.translatePage({
        imagePath: image.path,
        page: engine.currentPage.value,
        mangaName: mangaName.value,
        chapterName: chapterName.value
      })

      if (requestId !== translationRequestId) return
      currentTranslation.value = result
    } catch (error) {
      if (requestId !== translationRequestId) return
      currentTranslation.value = null
      translationError.value = error instanceof Error ? error.message : '翻译失败'
    } finally {
      if (requestId === translationRequestId) {
        translationBusy.value = false
      }
    }
  }

  watch(chapterPath, () => {
    void loadImages()
  })

  watch(
    [engine.readingMode, engine.pageMode, engine.turnDirection, engine.zoom, engine.alwaysShowUI, engine.aiTranslate],
    () => {
      schedulePersistPrefs()
    }
  )

  watch(
    [
      () => engine.aiTranslate.value,
      () => engine.currentPage.value,
      () => currentImage.value?.path,
      () => mangaName.value,
      () => chapterName.value
    ],
    () => {
      void runTranslationForCurrentPage()
    }
  )

  onMounted(() => {
    void loadPrefs()
    void loadImages()
  })

  const goBack = () => router.back()
  const openTranslationWorkbench = async () => {
    await window.translationAPI.openWorkbench()
  }

  return {
    ...engine,
    mangaName,
    chapterName,
    errorText,
    translationError,
    translationBusy,
    currentTranslation,
    currentPageBox,
    goBack,
    openTranslationWorkbench
  }
}