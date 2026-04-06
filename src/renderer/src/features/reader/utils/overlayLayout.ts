import type {
  TranslationOverlayBlock,
  TranslationOverlayPadding,
  TranslationOverlayWritingMode
} from '../../../../../shared'

export interface OverlayTextLayout {
  fontSize: number
  lineHeight: number
  paddingTop: number
  paddingRight: number
  paddingBottom: number
  paddingLeft: number
  writingMode: TranslationOverlayWritingMode
  displayText: string
  lines: string[]
  textAlign: 'center'
  scale: number
  fits: boolean
  gapPx: number
  contentWidthPx: number
  contentHeightPx: number
  lineBoxPx: number
  cellSizePx: number
}

export const OVERLAY_CARD_FONT_FAMILY =
  '"Hiragino Maru Gothic ProN", "Hiragino Sans GB", "Yuanti SC", "SF Pro Rounded", "Arial Rounded MT Bold", "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'

export const OVERLAY_TEXT_GAP_EM = 0.22
export const OVERLAY_HORIZONTAL_LETTER_SPACING_EM = OVERLAY_TEXT_GAP_EM
export const OVERLAY_VERTICAL_LETTER_SPACING_EM = OVERLAY_TEXT_GAP_EM

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

const resolvePadding = (
  widthPx: number,
  heightPx: number,
  padding?: TranslationOverlayPadding
) => {
  const defaults: TranslationOverlayPadding = {
    top: 0.16,
    right: 0.16,
    bottom: 0.16,
    left: 0.16
  }
  const resolved = padding || defaults
  const minVerticalGap = clamp(heightPx * 0.12, 7, 18)
  const minHorizontalGap = clamp(widthPx * 0.12, 8, 20)

  return {
    top: clamp(
      heightPx * resolved.top,
      minVerticalGap,
      Math.max(minVerticalGap, heightPx * 0.28)
    ),
    right: clamp(
      widthPx * resolved.right,
      minHorizontalGap,
      Math.max(minHorizontalGap, widthPx * 0.28)
    ),
    bottom: clamp(
      heightPx * resolved.bottom,
      minVerticalGap,
      Math.max(minVerticalGap, heightPx * 0.28)
    ),
    left: clamp(
      widthPx * resolved.left,
      minHorizontalGap,
      Math.max(minHorizontalGap, widthPx * 0.28)
    )
  }
}

let measurementContext: CanvasRenderingContext2D | null = null

const getMeasurementContext = () => {
  if (measurementContext) return measurementContext
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  measurementContext = canvas.getContext('2d')
  return measurementContext
}

const normalizeText = (text: string) =>
  text.replace(/\r\n/g, '\n').replace(/\u3000/g, ' ').trim()

const graphemes = (text: string) => Array.from(normalizeText(text))

const measureTextWidth = (
  text: string,
  fontSize: number,
  letterSpacingEm = 0
) => {
  const normalized = text.replace(/\n/g, '')
  const ctx = getMeasurementContext()
  const spacingPx = Math.max(0, normalized.length - 1) * fontSize * letterSpacingEm

  if (!ctx) return normalized.length * fontSize + spacingPx

  ctx.font = `600 ${fontSize}px ${OVERLAY_CARD_FONT_FAMILY}`
  return ctx.measureText(normalized).width + spacingPx
}

const truncateLineToWidth = (
  text: string,
  fontSize: number,
  maxWidth: number,
  letterSpacingEm: number
) => {
  const suffix = '…'
  if (measureTextWidth(text, fontSize, letterSpacingEm) <= maxWidth) return text

  const chars = Array.from(text)
  while (chars.length) {
    const candidate = `${chars.join('').trimEnd()}${suffix}`
    if (measureTextWidth(candidate, fontSize, letterSpacingEm) <= maxWidth) {
      return candidate
    }
    chars.pop()
  }

  return suffix
}

const wrapHorizontalText = (
  text: string,
  fontSize: number,
  maxWidth: number,
  letterSpacingEm: number
) => {
  const chars = graphemes(text)
  const lines: string[] = []
  let current = ''

  const pushCurrent = () => {
    const trimmed = current.trim()
    if (trimmed) lines.push(trimmed)
    current = ''
  }

  for (const char of chars) {
    if (char === '\n') {
      pushCurrent()
      continue
    }

    const next = `${current}${char}`
    if (!current || measureTextWidth(next, fontSize, letterSpacingEm) <= maxWidth) {
      current = next
      continue
    }

    pushCurrent()
    current = char === ' ' ? '' : char
  }

  pushCurrent()
  return lines.length ? lines : ['']
}

const wrapHorizontalTextToLineLimit = (
  text: string,
  fontSize: number,
  maxWidth: number,
  maxLines: number,
  letterSpacingEm: number
) => {
  const chars = graphemes(text)
  const lines: string[] = []
  let current = ''
  let truncated = false

  const commitLine = (forceEllipsis: boolean) => {
    const candidate = forceEllipsis
      ? truncateLineToWidth(current, fontSize, maxWidth, letterSpacingEm)
      : current.trim()
    lines.push(candidate || (forceEllipsis ? '…' : ''))
    current = ''
  }

  for (const char of chars) {
    if (char === '\n') {
      if (lines.length + 1 >= maxLines) {
        truncated = true
        commitLine(true)
        break
      }
      commitLine(false)
      continue
    }

    const next = `${current}${char}`
    if (!current || measureTextWidth(next, fontSize, letterSpacingEm) <= maxWidth) {
      current = next
      continue
    }

    if (lines.length + 1 >= maxLines) {
      current = `${current}${char}`
      truncated = true
      commitLine(true)
      break
    }

    commitLine(false)
    current = char === ' ' ? '' : char
  }

  if (!truncated && lines.length < maxLines) {
    const trimmed = current.trim()
    if (trimmed || lines.length === 0) lines.push(trimmed)
  }

  return {
    lines: lines.filter((line, index) => line || index === 0),
    truncated
  }
}

const splitIntoColumns = (chars: string[], charsPerColumn: number) => {
  const columns: string[] = []
  for (let index = 0; index < chars.length; index += charsPerColumn) {
    columns.push(chars.slice(index, index + charsPerColumn).join(''))
  }
  return columns.length ? columns : ['']
}

const HORIZONTAL_LINE_BOX_FACTOR = 1.1
const VERTICAL_CHAR_BOX_FACTOR = 1.12
const MAX_FONT_SIZE = 84
const WIDTH_SAFETY_FACTOR = 0.94
const HEIGHT_SAFETY_FACTOR = 0.94

interface LayoutAttempt {
  fontSize: number
  lineHeight: number
  displayText: string
  lines: string[]
  writingMode: TranslationOverlayWritingMode
  textAlign: 'center'
  fits: boolean
  scale: number
  score: number
  gapPx: number
  contentWidthPx: number
  contentHeightPx: number
  lineBoxPx: number
  cellSizePx: number
}

const fitHorizontal = (
  text: string,
  availableWidth: number,
  availableHeight: number,
  minSize: number,
  maxSize: number
): LayoutAttempt => {
  const normalized = normalizeText(text)
  let best: LayoutAttempt | null = null

  for (let fontSize = maxSize; fontSize >= minSize; fontSize -= 0.5) {
    const gapPx = fontSize * OVERLAY_HORIZONTAL_LETTER_SPACING_EM
    const maxWidth = availableWidth * WIDTH_SAFETY_FACTOR
    const maxHeight = availableHeight * HEIGHT_SAFETY_FACTOR
    const lines = wrapHorizontalText(
      normalized,
      fontSize,
      maxWidth,
      OVERLAY_HORIZONTAL_LETTER_SPACING_EM
    )
    const measuredWidth = Math.max(
      ...lines.map((line) =>
        measureTextWidth(line, fontSize, OVERLAY_HORIZONTAL_LETTER_SPACING_EM)
      ),
      0
    )
    const lineBoxPx = fontSize * HORIZONTAL_LINE_BOX_FACTOR
    const requiredHeight = lines.length * lineBoxPx + Math.max(0, lines.length - 1) * gapPx
    const fits = measuredWidth <= maxWidth && requiredHeight <= maxHeight

    best = {
      fontSize,
      lineHeight: 1,
      displayText: lines.join('\n'),
      lines,
      writingMode: 'horizontal-tb',
      textAlign: 'center',
      fits,
      scale: 1,
      score: fits ? fontSize * 1000 - lines.length : fontSize * 0.82,
      gapPx,
      contentWidthPx: clamp(measuredWidth, 0, maxWidth),
      contentHeightPx: clamp(requiredHeight, 0, maxHeight),
      lineBoxPx,
      cellSizePx: fontSize
    }

    if (fits) return best
  }

  const fallbackGapPx = minSize * OVERLAY_HORIZONTAL_LETTER_SPACING_EM
  const fallbackLineBoxPx = minSize * HORIZONTAL_LINE_BOX_FACTOR
  const maxWidth = availableWidth * WIDTH_SAFETY_FACTOR
  const maxHeight = availableHeight * HEIGHT_SAFETY_FACTOR
  const maxLines = Math.max(
    1,
    Math.floor((maxHeight + fallbackGapPx) / Math.max(fallbackLineBoxPx + fallbackGapPx, 1))
  )
  const truncated = wrapHorizontalTextToLineLimit(
    normalized,
    minSize,
    maxWidth,
    maxLines,
    OVERLAY_HORIZONTAL_LETTER_SPACING_EM
  )
  const measuredWidth = Math.max(
    ...truncated.lines.map((line) =>
      measureTextWidth(line, minSize, OVERLAY_HORIZONTAL_LETTER_SPACING_EM)
    ),
    0
  )
  const requiredHeight =
    truncated.lines.length * fallbackLineBoxPx +
    Math.max(0, truncated.lines.length - 1) * fallbackGapPx

  return {
    fontSize: minSize,
    lineHeight: 1,
    displayText: truncated.lines.join('\n') || '…',
    lines: truncated.lines,
    writingMode: 'horizontal-tb',
    textAlign: 'center',
    fits: true,
    scale: 1,
    score: minSize,
    gapPx: fallbackGapPx,
    contentWidthPx: clamp(measuredWidth, 0, maxWidth),
    contentHeightPx: clamp(requiredHeight, 0, maxHeight),
    lineBoxPx: fallbackLineBoxPx,
    cellSizePx: minSize
  }
}

const fitVertical = (
  text: string,
  availableWidth: number,
  availableHeight: number,
  minSize: number,
  maxSize: number
): LayoutAttempt => {
  const cleaned = normalizeText(text).replace(/\s+/g, '')
  const chars = Array.from(cleaned)
  let best: LayoutAttempt | null = null

  for (let fontSize = maxSize; fontSize >= minSize; fontSize -= 0.5) {
    const gapPx = fontSize * OVERLAY_VERTICAL_LETTER_SPACING_EM
    const cellSize = fontSize * VERTICAL_CHAR_BOX_FACTOR
    const maxWidth = availableWidth * WIDTH_SAFETY_FACTOR
    const maxHeight = availableHeight * HEIGHT_SAFETY_FACTOR
    const charsPerColumn = Math.max(
      1,
      Math.floor((maxHeight + gapPx) / Math.max(cellSize + gapPx, 1))
    )
    const columns = splitIntoColumns(chars, charsPerColumn)
    const requiredWidth = columns.length * cellSize + Math.max(0, columns.length - 1) * gapPx
    const tallestColumn = Math.max(...columns.map((column) => column.length), 0)
    const requiredHeight = tallestColumn * cellSize + Math.max(0, tallestColumn - 1) * gapPx
    const fits = requiredWidth <= maxWidth && requiredHeight <= maxHeight

    best = {
      fontSize,
      lineHeight: 1,
      displayText: cleaned,
      lines: columns,
      writingMode: 'vertical-rl',
      textAlign: 'center',
      fits,
      scale: 1,
      score: fits ? fontSize * 1000 - columns.length : fontSize * 0.82,
      gapPx,
      contentWidthPx: clamp(requiredWidth, 0, maxWidth),
      contentHeightPx: clamp(requiredHeight, 0, maxHeight),
      lineBoxPx: cellSize,
      cellSizePx: cellSize
    }

    if (fits) return best
  }

  const fallbackGapPx = minSize * OVERLAY_VERTICAL_LETTER_SPACING_EM
  const fallbackCellSize = minSize * VERTICAL_CHAR_BOX_FACTOR
  const maxWidth = availableWidth * WIDTH_SAFETY_FACTOR
  const maxHeight = availableHeight * HEIGHT_SAFETY_FACTOR
  const charsPerColumn = Math.max(
    1,
    Math.floor((maxHeight + fallbackGapPx) / Math.max(fallbackCellSize + fallbackGapPx, 1))
  )
  const columnCapacity = Math.max(
    1,
    Math.floor((maxWidth + fallbackGapPx) / Math.max(fallbackCellSize + fallbackGapPx, 1))
  )
  const capacity = Math.max(1, charsPerColumn * columnCapacity)
  const truncatedChars = chars.slice(0, capacity)
  const wasTruncated = chars.length > capacity

  if (wasTruncated) {
    if (truncatedChars.length === 0) truncatedChars.push('…')
    else truncatedChars[truncatedChars.length - 1] = '…'
  }

  const columns = splitIntoColumns(truncatedChars, charsPerColumn)
  const tallestColumn = Math.max(...columns.map((column) => column.length), 0)
  const requiredWidth =
    columns.length * fallbackCellSize + Math.max(0, columns.length - 1) * fallbackGapPx
  const requiredHeight =
    tallestColumn * fallbackCellSize + Math.max(0, tallestColumn - 1) * fallbackGapPx

  return {
    fontSize: minSize,
    lineHeight: 1,
    displayText: truncatedChars.join('') || '…',
    lines: columns,
    writingMode: 'vertical-rl',
    textAlign: 'center',
    fits: true,
    scale: 1,
    score: minSize,
    gapPx: fallbackGapPx,
    contentWidthPx: clamp(requiredWidth, 0, maxWidth),
    contentHeightPx: clamp(requiredHeight, 0, maxHeight),
    lineBoxPx: fallbackCellSize,
    cellSizePx: fallbackCellSize
  }
}

export const buildOverlayTextLayout = (
  block: TranslationOverlayBlock,
  widthPx: number,
  heightPx: number
): OverlayTextLayout => {
  const sourceMode =
    block.writingMode || (block.sourceDirection === 'vertical' ? 'vertical-rl' : 'horizontal-tb')
  const padding = resolvePadding(widthPx, heightPx, block.padding)
  const availableWidth = Math.max(1, widthPx - padding.left - padding.right)
  const availableHeight = Math.max(1, heightPx - padding.top - padding.bottom)
  const minSize = clamp(Math.min(availableWidth, availableHeight) * 0.12, 4.5, 8)
  const maxSize = clamp(
    Math.min(availableWidth, availableHeight) * 1.02,
    minSize,
    MAX_FONT_SIZE
  )

  const horizontal = fitHorizontal(
    block.translatedText,
    availableWidth,
    availableHeight,
    minSize,
    maxSize
  )
  const vertical = fitVertical(
    block.translatedText,
    availableWidth,
    availableHeight,
    minSize,
    maxSize
  )

  const preferred = sourceMode === 'vertical-rl' ? vertical : horizontal
  const alternative = sourceMode === 'vertical-rl' ? horizontal : vertical

  const chosen =
    preferred.fits || !alternative.fits || alternative.fontSize < preferred.fontSize + 2
      ? preferred
      : alternative

  return {
    fontSize: chosen.fontSize,
    lineHeight: chosen.lineHeight,
    paddingTop: padding.top,
    paddingRight: padding.right,
    paddingBottom: padding.bottom,
    paddingLeft: padding.left,
    writingMode: chosen.writingMode,
    displayText: chosen.displayText,
    lines: chosen.lines,
    textAlign: 'center',
    scale: 1,
    fits: chosen.fits,
    gapPx: chosen.gapPx,
    contentWidthPx: chosen.contentWidthPx,
    contentHeightPx: chosen.contentHeightPx,
    lineBoxPx: chosen.lineBoxPx,
    cellSizePx: chosen.cellSizePx
  }
}