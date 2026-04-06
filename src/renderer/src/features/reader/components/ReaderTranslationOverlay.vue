<template>
  <div v-if="box && blocks.length" class="translation-layer" :style="layerStyle">
    <div
      v-for="block in blocks"
      :key="block.id"
      class="translation-block"
      :style="blockStyle(block)"
      :title="`${block.sourceText}\n——\n${block.translatedText}`"
    >
      <div class="translation-text-shell" :style="shellStyle(block)">
        <div class="translation-flow" :class="flowClass(block)" :style="flowStyle(block)">
          <div
            v-for="(line, lineIndex) in getLayout(block).lines"
            :key="`${block.id}-${lineIndex}`"
            class="translation-line"
            :class="lineClass(block)"
            :style="lineStyle(block)"
          >
            <span
              v-for="(char, charIndex) in splitGraphemes(line)"
              :key="`${block.id}-${lineIndex}-${charIndex}`"
              class="translation-char"
              :class="charClass(block)"
              :style="charStyle(block)"
            >
              {{ char === ' ' ? '\u00A0' : char }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CSSProperties, PropType } from 'vue'
import type { PageViewportBox } from '../models'
import type { TranslationOverlayBlock } from '../../../../../shared'
import {
  OVERLAY_CARD_FONT_FAMILY,
  buildOverlayTextLayout
} from '../utils/overlayLayout'

const props = defineProps({
  box: {
    type: Object as PropType<PageViewportBox | null>,
    default: null
  },
  blocks: {
    type: Array as PropType<TranslationOverlayBlock[]>,
    default: () => []
  }
})

const layerStyle = computed<CSSProperties>(() => {
  if (!props.box) return {}

  return {
    left: `${props.box.x}px`,
    top: `${props.box.y}px`,
    width: `${props.box.width}px`,
    height: `${props.box.height}px`
  }
})

const splitGraphemes = (text: string) => Array.from(text)

const CARD_RADIUS_PX = 7
const CARD_SAFE_MARGIN_PX = 10
const CARD_BACKGROUND = 'rgba(24, 27, 34, 0.58)'
const CARD_TEXT_COLOR = '#f8f7fb'

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

const resolveSafeRect = (block: TranslationOverlayBlock) => {
  const layerWidth = Math.max(props.box?.width || 0, 1)
  const layerHeight = Math.max(props.box?.height || 0, 1)
  const safeX = Math.min(0.08, CARD_SAFE_MARGIN_PX / layerWidth)
  const safeY = Math.min(0.08, CARD_SAFE_MARGIN_PX / layerHeight)

  const maxWidth = Math.max(0.01, 1 - safeX * 2)
  const maxHeight = Math.max(0.01, 1 - safeY * 2)
  const width = clamp(block.rect.width, 0.01, maxWidth)
  const height = clamp(block.rect.height, 0.01, maxHeight)
  const x = clamp(block.rect.x, safeX, Math.max(safeX, 1 - safeX - width))
  const y = clamp(block.rect.y, safeY, Math.max(safeY, 1 - safeY - height))

  return { x, y, width, height }
}

const layoutMap = computed(() => {
  const map = new Map<
    TranslationOverlayBlock['id'],
    ReturnType<typeof buildOverlayTextLayout>
  >()
  const layerWidth = props.box?.width || 0
  const layerHeight = props.box?.height || 0

  for (const block of props.blocks) {
    const rect = resolveSafeRect(block)
    const widthPx = Math.max(1, layerWidth * rect.width)
    const heightPx = Math.max(1, layerHeight * rect.height)
    map.set(block.id, buildOverlayTextLayout(block, widthPx, heightPx))
  }

  return map
})

const getLayout = (block: TranslationOverlayBlock) => {
  const layout = layoutMap.value.get(block.id)
  if (layout) return layout

  const layerWidth = props.box?.width || 0
  const layerHeight = props.box?.height || 0
  const rect = resolveSafeRect(block)
  const widthPx = Math.max(1, layerWidth * rect.width)
  const heightPx = Math.max(1, layerHeight * rect.height)

  return buildOverlayTextLayout(block, widthPx, heightPx)
}

const isVerticalLayout = (block: TranslationOverlayBlock) =>
  getLayout(block).writingMode === 'vertical-rl'

const blockStyle = (block: TranslationOverlayBlock): CSSProperties => {
  const rect = resolveSafeRect(block)

  return {
    left: `${rect.x * 100}%`,
    top: `${rect.y * 100}%`,
    width: `${Math.max(1, rect.width * 100)}%`,
    height: `${Math.max(1, rect.height * 100)}%`,
    borderRadius: `${CARD_RADIUS_PX}px`,
    background: CARD_BACKGROUND
  }
}

const shellStyle = (block: TranslationOverlayBlock): CSSProperties => {
  const layout = getLayout(block)

  return {
    paddingTop: `${layout.paddingTop}px`,
    paddingRight: `${layout.paddingRight}px`,
    paddingBottom: `${layout.paddingBottom}px`,
    paddingLeft: `${layout.paddingLeft}px`
  }
}

const flowClass = (block: TranslationOverlayBlock) =>
  isVerticalLayout(block)
    ? 'translation-flow--vertical'
    : 'translation-flow--horizontal'

const flowStyle = (block: TranslationOverlayBlock): CSSProperties => {
  const layout = getLayout(block)
  const isVertical = layout.writingMode === 'vertical-rl'

  return {
    width: `${layout.contentWidthPx}px`,
    height: `${layout.contentHeightPx}px`,
    rowGap: isVertical ? undefined : `${layout.gapPx}px`,
    columnGap: isVertical ? `${layout.gapPx}px` : undefined
  }
}

const lineClass = (block: TranslationOverlayBlock) =>
  isVerticalLayout(block)
    ? 'translation-line--vertical'
    : 'translation-line--horizontal'

const lineStyle = (block: TranslationOverlayBlock): CSSProperties => {
  const layout = getLayout(block)
  const isVertical = layout.writingMode === 'vertical-rl'

  return {
    minHeight: isVertical ? undefined : `${layout.lineBoxPx}px`,
    minWidth: isVertical ? `${layout.lineBoxPx}px` : undefined,
    rowGap: isVertical ? `${layout.gapPx}px` : undefined,
    columnGap: isVertical ? undefined : `${layout.gapPx}px`
  }
}

const charClass = (block: TranslationOverlayBlock) =>
  isVerticalLayout(block)
    ? 'translation-char--vertical'
    : 'translation-char--horizontal'

const charStyle = (block: TranslationOverlayBlock): CSSProperties => {
  const layout = getLayout(block)
  const isVertical = layout.writingMode === 'vertical-rl'
  const cellPx = Math.round(layout.cellSizePx * 100) / 100

  return {
    fontSize: `${layout.fontSize}px`,
    lineHeight: '1',
    fontFamily: OVERLAY_CARD_FONT_FAMILY,
    fontWeight: 600,
    color: CARD_TEXT_COLOR,
    textAlign: 'center',
    width: isVertical ? `${cellPx}px` : undefined,
    height: isVertical ? `${cellPx}px` : undefined,
    minWidth: isVertical ? `${cellPx}px` : undefined,
    minHeight: isVertical ? `${cellPx}px` : undefined,
    textShadow: 'none'
  }
}
</script>

<style scoped>
.translation-layer {
  position: absolute;
  pointer-events: none;
  z-index: 70;
}

.translation-block {
  position: absolute;
  overflow: hidden;
  box-sizing: border-box;
}

.translation-text-shell {
  position: absolute;
  inset: 0;
  display: grid;
  overflow: hidden;
  box-sizing: border-box;
  place-items: center;
}

.translation-flow {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
}

.translation-flow--horizontal {
  flex-direction: column;
}

.translation-flow--vertical {
  flex-direction: row-reverse;
}

.translation-line {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
}

.translation-line--horizontal {
  flex-direction: row;
}

.translation-line--vertical {
  flex-direction: column;
}

.translation-char {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  overflow: visible;
  box-sizing: border-box;
  white-space: pre;
  text-rendering: geometricPrecision;
  font-kerning: none;
  font-feature-settings: normal;
}
</style>