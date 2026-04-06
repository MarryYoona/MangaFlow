import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type {
  CanvasImage,
  LayoutAnchor,
  PageMode,
  PageViewportBox,
  RatioStats,
  ReaderImage,
  ReadingMode,
  TurnDirection
} from '../models'
import { toSafeFileSrc } from '../../../shared/utils/fileSrc'

export const useReaderEngine = () => {
  const images = ref<ReaderImage[]>([])
  const canvasImages = ref<CanvasImage[]>([])

  const zoom = ref(50)
  const showSetting = ref(false)
  const alwaysShowUI = ref(false)
  const aiTranslate = ref(false)
  const uiVisible = ref(true)

  const readingMode = ref<ReadingMode>('scroll')
  const pageMode = ref<PageMode>('single')
  const turnDirection = ref<TurnDirection>('normal')

  const frameRef = ref<HTMLElement | null>(null)
  const readerRef = ref<HTMLElement | null>(null)
  const canvasRef = ref<HTMLCanvasElement | null>(null)

  const currentPage = ref(1)
  const pageRenderBoxes = ref<Record<number, PageViewportBox>>({})

  const SIDER_EXPANDED_WIDTH = 240
  let layoutBaseWidth = 0
  let viewportWidth = 0
  let viewportHeight = 0
  let pageTops: number[] = []
  let pageHeights: number[] = []
  let totalHeight = 0
  const cameraY = ref(0)
  let lastPagingTime = 0

  let hideTimer: ReturnType<typeof setTimeout> | null = null
  let resizeObserver: ResizeObserver | null = null
  let renderRaf: number | null = null
  let resizeRaf: number | null = null
  let sliderRaf: number | null = null
  let pendingPage: number | null = null

  const isHoverRight = ref(false)
  const isHoveringUI = ref(false)
  const customCursorX = ref(-100)
  const customCursorY = ref(-100)

  const maxImageCount = computed(() => Math.max(1, images.value.length))

  const maxDisplayPage = computed(() => {
    if (readingMode.value === 'paging' && pageMode.value === 'double') {
      return Math.ceil(maxImageCount.value / 2) || 1
    }
    return maxImageCount.value
  })

  const displayPage = computed(() => {
    if (readingMode.value === 'paging' && pageMode.value === 'double') {
      return Math.ceil(currentPage.value / 2) || 1
    }
    return currentPage.value
  })

  const progressPercent = computed(() => {
    if (images.value.length === 0) return 0
    if (maxDisplayPage.value <= 1) return 100
    return ((displayPage.value - 1) / (maxDisplayPage.value - 1)) * 100
  })

  const percentToDisplayPage = (percent: number) => {
    if (maxDisplayPage.value <= 1) return 1
    const p = Math.max(0, Math.min(100, percent))
    const v = 1 + (p / 100) * (maxDisplayPage.value - 1)
    return Math.min(maxDisplayPage.value, Math.max(1, Math.round(v)))
  }

  const convertDisplayPageToImageIndex = (dispPage: number) => {
    if (readingMode.value === 'paging' && pageMode.value === 'double') {
      return Math.min(maxImageCount.value, (dispPage - 1) * 2 + 1)
    }
    return dispPage
  }

  const clampImagePage = (p: number) => Math.min(maxImageCount.value, Math.max(1, p))
  const clampCamera = (y: number) => Math.max(0, Math.min(y, Math.max(0, totalHeight - viewportHeight)))
  const hasViewport = () => viewportWidth > 0 && viewportHeight > 0

  const ratioStats = ref<RatioStats>({ total: 0, portrait: 0, landscape: 0, longPortrait: 0 })
  const autoDetectApplied = ref(false)
  const AUTO_DETECT_SAMPLE = 10

  const resetRatioStats = () => {
    ratioStats.value = { total: 0, portrait: 0, landscape: 0, longPortrait: 0 }
    autoDetectApplied.value = false
  }

  const tryAutoDetectReadingMode = () => {
    if (autoDetectApplied.value) return

    const s = ratioStats.value
    if (s.total <= 0) return

    const need = Math.min(images.value.length || s.total, AUTO_DETECT_SAMPLE)
    if (s.total < need) return

    if (s.longPortrait > 0) {
      readingMode.value = 'scroll'
    } else {
      readingMode.value = 'paging'
      pageMode.value = 'single'
      turnDirection.value = 'normal'
    }

    autoDetectApplied.value = true
  }

  const afterTwoFrames = (fn: () => void) => {
    requestAnimationFrame(() => requestAnimationFrame(fn))
  }

  const initLayoutBaseWidthOnce = () => {
    if (layoutBaseWidth > 0) return
    const w = Math.floor(window.innerWidth - SIDER_EXPANDED_WIDTH)
    layoutBaseWidth = Math.max(1, w)
  }

  const updateViewport = () => {
    const container = readerRef.value
    const canvas = canvasRef.value
    if (!container || !canvas) {
      viewportWidth = 0
      viewportHeight = 0
      return
    }
    viewportWidth = container.clientWidth
    viewportHeight = container.clientHeight
    if (!hasViewport()) return

    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.max(1, Math.floor(viewportWidth * dpr))
    canvas.height = Math.max(1, Math.floor(viewportHeight * dpr))
    canvas.style.width = `${viewportWidth}px`
    canvas.style.height = `${viewportHeight}px`

    const ctx = canvas.getContext('2d')
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    initLayoutBaseWidthOnce()
  }

  const safeUpdateViewport = () => {
    updateViewport()
    return hasViewport()
  }

  const calcLayout = () => {
    pageTops = []
    pageHeights = []
    totalHeight = 0
    if (!hasViewport()) return
    initLayoutBaseWidthOnce()
    const targetWidth = layoutBaseWidth * (zoom.value / 100)

    for (let i = 0; i < canvasImages.value.length; i++) {
      const item = canvasImages.value[i]
      const w = item.loaded && item.w > 0 ? item.w : 1
      const h = item.loaded && item.h > 0 ? item.h : 1
      const scale = targetWidth / w
      const height = Math.max(1, h * scale)
      pageTops[i] = totalHeight
      pageHeights[i] = height
      totalHeight += height
    }
  }

  const getAnchor = (): LayoutAnchor | null => {
    if (canvasImages.value.length === 0 || !hasViewport() || totalHeight <= 0) return null

    const maxScroll = Math.max(0, totalHeight - viewportHeight)
    const lockToBottom = cameraY.value >= maxScroll - 1

    const ratio = totalHeight > 0 ? cameraY.value / totalHeight : 0
    return {
      ratio: Math.max(0, Math.min(1, ratio)),
      lockToBottom
    }
  }

  const applyAnchor = (anchor: LayoutAnchor | null) => {
    if (!anchor || !hasViewport() || totalHeight <= 0) return

    if (anchor.lockToBottom) {
      cameraY.value = clampCamera(totalHeight - viewportHeight)
      return
    }

    const next = anchor.ratio * totalHeight
    cameraY.value = clampCamera(next)
  }

  const calcCameraForImagePage = (imgPage: number) => {
    const p = clampImagePage(imgPage)
    if (!hasViewport() || totalHeight <= 0) return 0
    if (p === maxImageCount.value) return clampCamera(totalHeight - viewportHeight)
    return clampCamera(pageTops[p - 1] ?? 0)
  }

  const updateCurrentPageByCamera = () => {
    if (readingMode.value !== 'scroll') return
    if (canvasImages.value.length === 0 || !hasViewport() || totalHeight <= 0) {
      currentPage.value = 1
      return
    }
    const maxScroll = Math.max(0, totalHeight - viewportHeight)
    if (cameraY.value >= maxScroll - 1) {
      currentPage.value = maxImageCount.value
      return
    }
    let page = 1
    for (let i = 0; i < pageTops.length; i++) {
      const top = pageTops[i] ?? 0
      const bottom = top + (pageHeights[i] ?? 0)
      if (bottom > cameraY.value + 1) {
        page = i + 1
        break
      }
    }
    currentPage.value = clampImagePage(page)
  }

  const requestRender = () => {
    if (renderRaf) return
    renderRaf = requestAnimationFrame(render)
  }

  const goNextPage = () => {
    if (canvasImages.value.length === 0) return
    const nextDisp = Math.min(maxDisplayPage.value, displayPage.value + 1)
    currentPage.value = convertDisplayPageToImageIndex(nextDisp)
    requestRender()
  }

  const goPrevPage = () => {
    if (canvasImages.value.length === 0) return
    const prevDisp = Math.max(1, displayPage.value - 1)
    currentPage.value = convertDisplayPageToImageIndex(prevDisp)
    requestRender()
  }

  const refreshScrollLayoutForZoom = () => {
    if (!safeUpdateViewport()) return
    const anchor = getAnchor()
    calcLayout()
    applyAnchor(anchor)
    cameraY.value = clampCamera(cameraY.value)
    updateCurrentPageByCamera()
  }

  watch([readingMode, pageMode, turnDirection], ([newReading, newPageMode], [oldReading, oldPageMode]) => {
    const keepPage = clampImagePage(currentPage.value)
    const wasDoublePaging = oldReading === 'paging' && oldPageMode === 'double'
    const leavingDoublePaging = wasDoublePaging && (newReading !== 'paging' || newPageMode !== 'double')

    let targetPage = keepPage
    if (leavingDoublePaging) {
      const disp = Math.ceil(keepPage / 2)
      targetPage = clampImagePage((disp - 1) * 2 + 1)
    }

    if (newReading === 'paging') {
      currentPage.value = targetPage
    } else {
      currentPage.value = targetPage
      refreshScrollLayoutForZoom()

      if (maxImageCount.value === 1) {
        setCamera(0)
      } else {
        setCamera(calcCameraForImagePage(targetPage))
      }
    }

    requestRender()
  })

  const renderScroll = (ctx: CanvasRenderingContext2D) => {
    if (totalHeight <= 0) {
      pageRenderBoxes.value = {}
      return
    }
    const boxes: Record<number, PageViewportBox> = {}
    const viewTop = cameraY.value
    const viewBottom = cameraY.value + viewportHeight

    for (let i = 0; i < canvasImages.value.length; i++) {
      const top = pageTops[i] ?? 0
      const height = pageHeights[i] ?? 0
      const bottom = top + height
      if (bottom < viewTop - 1) continue
      if (top > viewBottom + 1) break

      const item = canvasImages.value[i]
      if (!item.loaded || item.w <= 0 || item.h <= 0) continue

      const scale = height / item.h
      const width = item.w * scale
      const x = Math.max(0, (viewportWidth - width) / 2)
      const y = top - cameraY.value

      boxes[i + 1] = { page: i + 1, x, y, width, height }
      ctx.drawImage(item.img, x, y, width, height)
    }

    pageRenderBoxes.value = boxes
  }

  const renderPaging = (ctx: CanvasRenderingContext2D) => {
    const boxes: Record<number, PageViewportBox> = {}
    const isDouble = pageMode.value === 'double'
    const isJapan = turnDirection.value === 'japan'

    const logicBaseW = layoutBaseWidth || viewportWidth
    const baseScale = zoom.value / 50

    const drawPage = (
      page: number,
      item: CanvasImage,
      targetX: number,
      targetY: number,
      targetW: number,
      targetH: number
    ) => {
      if (!item.loaded || item.w <= 0 || item.h <= 0) return
      boxes[page] = { page, x: targetX, y: targetY, width: targetW, height: targetH }
      ctx.drawImage(item.img, targetX, targetY, targetW, targetH)
    }

    const p1Index = convertDisplayPageToImageIndex(displayPage.value) - 1
    const img1 = canvasImages.value[p1Index]
    if (!img1) {
      pageRenderBoxes.value = boxes
      return
    }

    if (!isDouble) {
      const fitSingleScale = img1.loaded ? Math.min(logicBaseW / img1.w, viewportHeight / img1.h) * baseScale : 1
      const w = img1.w * fitSingleScale
      const h = img1.h * fitSingleScale
      drawPage(p1Index + 1, img1, (viewportWidth - w) / 2, (viewportHeight - h) / 2, w, h)
      pageRenderBoxes.value = boxes
      return
    }

    const p2Index = p1Index + 1
    const img2 = p2Index < canvasImages.value.length ? canvasImages.value[p2Index] : null

    if (!img2 || !img2.loaded) {
      const fitSingleScale = img1.loaded ? Math.min(logicBaseW / img1.w, viewportHeight / img1.h) * baseScale : 1
      const w = img1.w * fitSingleScale
      const h = img1.h * fitSingleScale
      drawPage(p1Index + 1, img1, (viewportWidth - w) / 2, (viewportHeight - h) / 2, w, h)
      pageRenderBoxes.value = boxes
      return
    }

    const totalW = img1.w + img2.w
    const maxH = Math.max(img1.h, img2.h)
    const fitDoubleScale = Math.min(logicBaseW / totalW, viewportHeight / maxH) * baseScale

    const w1 = img1.w * fitDoubleScale
    const h1 = img1.h * fitDoubleScale
    const w2 = img2.w * fitDoubleScale
    const h2 = img2.h * fitDoubleScale

    const combinedW = w1 + w2
    const startX = (viewportWidth - combinedW) / 2

    if (isJapan) {
      drawPage(p2Index + 1, img2, startX, (viewportHeight - h2) / 2, w2, h2)
      drawPage(p1Index + 1, img1, startX + w2, (viewportHeight - h1) / 2, w1, h1)
    } else {
      drawPage(p1Index + 1, img1, startX, (viewportHeight - h1) / 2, w1, h1)
      drawPage(p2Index + 1, img2, startX + w1, (viewportHeight - h2) / 2, w2, h2)
    }

    pageRenderBoxes.value = boxes
  }

  const render = () => {
    renderRaf = null
    const canvas = canvasRef.value
    if (!canvas || !hasViewport() || canvasImages.value.length === 0) {
      pageRenderBoxes.value = {}
      return
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#0d0d0f'
    ctx.fillRect(0, 0, viewportWidth, viewportHeight)

    if (readingMode.value === 'scroll') {
      renderScroll(ctx)
    } else {
      renderPaging(ctx)
    }
  }

  const setCamera = (y: number) => {
    if (readingMode.value !== 'scroll') return
    cameraY.value = clampCamera(y)
    updateCurrentPageByCamera()
    requestRender()
  }

  const onWheel = (e: WheelEvent) => {
    if (canvasImages.value.length === 0 || !hasViewport()) return
    e.preventDefault()

    if (readingMode.value === 'scroll') {
      setCamera(cameraY.value + e.deltaY)
    } else {
      const now = performance.now()
      if (now - lastPagingTime < 250) return
      if (Math.abs(e.deltaY) < 10) return

      lastPagingTime = now
      if (e.deltaY > 0) goNextPage()
      else goPrevPage()
    }
  }

  const onKeydown = (e: KeyboardEvent) => {
    if (canvasImages.value.length === 0 || !hasViewport()) return
    const keys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']
    if (!keys.includes(e.key)) return
    e.preventDefault()

    if (readingMode.value === 'scroll') {
      const step = Math.max(40, viewportHeight * 0.1)
      if (e.key === 'ArrowDown') setCamera(cameraY.value + step)
      if (e.key === 'ArrowUp') setCamera(cameraY.value - step)
    } else {
      let next = e.key === 'ArrowDown' || e.key === 'ArrowRight'
      if (turnDirection.value === 'japan' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        next = !next
      }
      next ? goNextPage() : goPrevPage()
    }
  }

  const onProgressSlide = (percent: number) => {
    if (maxDisplayPage.value <= 1) return
    const dispPage = percentToDisplayPage(percent)
    pendingPage = dispPage
    if (sliderRaf) return
    sliderRaf = requestAnimationFrame(() => {
      sliderRaf = null
      if (pendingPage == null) return
      const imgId = convertDisplayPageToImageIndex(pendingPage)
      if (readingMode.value === 'scroll') {
        setCamera(calcCameraForImagePage(imgId))
      } else {
        currentPage.value = clampImagePage(imgId)
        requestRender()
      }
      pendingPage = null
    })
  }

  const onProgressCommit = (percent: number) => {
    if (maxDisplayPage.value <= 1) return
    const dispPage = percentToDisplayPage(percent)
    const imgId = convertDisplayPageToImageIndex(dispPage)
    if (readingMode.value === 'scroll') {
      setCamera(calcCameraForImagePage(imgId))
    } else {
      currentPage.value = clampImagePage(imgId)
      requestRender()
    }
  }

  const applyZoom = (next: number) => {
    if (next === zoom.value || canvasImages.value.length === 0) return
    zoom.value = next
    if (!safeUpdateViewport()) return

    if (readingMode.value === 'scroll') {
      const anchor = getAnchor()
      calcLayout()
      applyAnchor(anchor)
      updateCurrentPageByCamera()
    }
    requestRender()
  }

  const zoomIn = () => applyZoom(Math.min(100, zoom.value + 5))
  const zoomOut = () => applyZoom(Math.max(50, zoom.value - 5))

  const commitResize = () => {
    if (!safeUpdateViewport()) return
    if (readingMode.value === 'scroll') {
      const anchor = getAnchor()
      calcLayout()
      applyAnchor(anchor)
      cameraY.value = clampCamera(cameraY.value)
      updateCurrentPageByCamera()
    }
    render()
  }

  const resetHideTimer = () => {
    uiVisible.value = true
    if (hideTimer) clearTimeout(hideTimer)
    if (!alwaysShowUI.value) {
      hideTimer = setTimeout(() => {
        uiVisible.value = false
      }, 2500)
    }
  }

  const checkHoverUI = (y: number, rectHeight: number) => {
    if (showSetting.value) return true
    if (uiVisible.value) {
      if (y <= 48) return true
      if (y >= rectHeight - 90) return true
    }
    return false
  }

  const onMouseMove = (e: MouseEvent) => {
    resetHideTimer()
    if (readingMode.value === 'paging' && frameRef.value) {
      const rect = frameRef.value.getBoundingClientRect()
      const py = e.clientY - rect.top
      const px = e.clientX - rect.left

      isHoveringUI.value = checkHoverUI(py, rect.height)
      customCursorX.value = px
      customCursorY.value = py

      isHoverRight.value = px > rect.width / 2
    }
  }

  const onFrameClick = () => {
    if (readingMode.value !== 'paging') return
    if (showSetting.value || isHoveringUI.value) return

    if (isHoverRight.value) {
      turnDirection.value === 'japan' ? goPrevPage() : goNextPage()
    } else {
      turnDirection.value === 'japan' ? goNextPage() : goPrevPage()
    }
  }

  const onMouseLeave = () => {
    if (!alwaysShowUI.value) uiVisible.value = false
    isHoveringUI.value = false
    customCursorX.value = -100
    customCursorY.value = -100
  }

  watch(alwaysShowUI, (v) => {
    if (v) {
      uiVisible.value = true
      if (hideTimer) clearTimeout(hideTimer)
      hideTimer = null
    } else {
      resetHideTimer()
    }
  })

  const setImages = (list: ReaderImage[]) => {
    images.value = Array.isArray(list) ? list : []
    resetRatioStats()

    canvasImages.value = images.value.map((info) => {
      const img = new Image()
      const item: CanvasImage = { img, loaded: false, w: 0, h: 0 }
      img.onload = () => {
        item.loaded = true
        item.w = img.naturalWidth
        item.h = img.naturalHeight

        const ratio = item.h / Math.max(1, item.w)
        ratioStats.value.total += 1
        if (item.h >= item.w) ratioStats.value.portrait += 1
        else ratioStats.value.landscape += 1
        if (ratio >= 1.6) ratioStats.value.longPortrait += 1
        tryAutoDetectReadingMode()

        if (!safeUpdateViewport()) return
        if (readingMode.value === 'scroll') {
          const anchor = getAnchor()
          calcLayout()
          applyAnchor(anchor)
          cameraY.value = clampCamera(cameraY.value)
          updateCurrentPageByCamera()
        }
        requestRender()
      }
      img.onerror = () => {
        item.loaded = false
      }
      img.src = toSafeFileSrc(info.dataUrl)
      return item
    })

    pageRenderBoxes.value = {}
    cameraY.value = 0
    currentPage.value = 1
    afterTwoFrames(() => {
      if (!safeUpdateViewport()) return
      if (readingMode.value === 'scroll') {
        calcLayout()
        cameraY.value = clampCamera(cameraY.value)
        updateCurrentPageByCamera()
      }
      requestRender()
    })
  }

  const clearImages = () => {
    images.value = []
    canvasImages.value = []
    pageRenderBoxes.value = {}
    cameraY.value = 0
    currentPage.value = 1
    requestRender()
  }

  onMounted(() => {
    initLayoutBaseWidthOnce()
    resetHideTimer()

    const frame = frameRef.value
    if (frame) frame.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeydown)

    resizeObserver = new ResizeObserver(() => {
      if (canvasImages.value.length === 0) return
      if (resizeRaf) return
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null
        commitResize()
      })
    })
    if (frameRef.value) resizeObserver.observe(frameRef.value)
  })

  onBeforeUnmount(() => {
    const frame = frameRef.value
    if (frame) frame.removeEventListener('wheel', onWheel)
    window.removeEventListener('keydown', onKeydown)
    if (hideTimer) clearTimeout(hideTimer)
    if (renderRaf) cancelAnimationFrame(renderRaf)
    if (sliderRaf) cancelAnimationFrame(sliderRaf)
    if (resizeRaf) cancelAnimationFrame(resizeRaf)
    if (resizeObserver) {
      resizeObserver.disconnect()
      resizeObserver = null
    }
  })

  return {
    frameRef,
    readerRef,
    canvasRef,
    images,
    zoom,
    showSetting,
    alwaysShowUI,
    aiTranslate,
    uiVisible,
    readingMode,
    pageMode,
    turnDirection,
    currentPage,
    pageRenderBoxes,
    maxDisplayPage,
    displayPage,
    progressPercent,
    isHoverRight,
    isHoveringUI,
    customCursorX,
    customCursorY,
    onMouseMove,
    onMouseLeave,
    onFrameClick,
    onProgressSlide,
    onProgressCommit,
    zoomIn,
    zoomOut,
    setImages,
    clearImages
  }
}