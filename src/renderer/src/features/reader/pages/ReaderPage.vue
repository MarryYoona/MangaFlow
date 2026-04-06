<template>
  <div class="reader-shell">
    <div
      ref="frameRef"
      class="reader-frame"
      @mousemove="onMouseMove"
      @mouseleave="onMouseLeave"
      @click="onFrameClick"
    >
      <div
        ref="readerRef"
        class="reader-container"
        :class="{ 'paging-mode': readingMode === 'paging' }"
      >
        <div v-if="images.length === 0 && !errorText" class="center-state">
          <n-icon size="44">
            <ImagesOutline />
          </n-icon>
          <span>暂无图片</span>
        </div>

        <div v-else-if="errorText" class="center-state">
          <n-icon size="44">
            <AlertCircleOutline />
          </n-icon>
          <span>{{ errorText }}</span>
        </div>

        <div v-else class="canvas-wrap">
          <canvas ref="canvasRef" class="reader-canvas"></canvas>
        </div>
      </div>

      <ReaderTranslationOverlay
        v-if="aiTranslate && currentTranslation && currentPageBox"
        :box="currentPageBox"
        :blocks="currentTranslation.blocks"
      />

      <transition name="fade-ui">
        <div
          v-if="
            readingMode === 'paging' &&
            images.length > 0 &&
            uiVisible &&
            !isHoveringUI
          "
          class="custom-cursor-indicator"
          :style="{ left: customCursorX + 'px', top: customCursorY + 'px' }"
        >
          <n-icon size="28">
            <ChevronForwardOutline v-if="isHoverRight" />
            <ChevronBackOutline v-else />
          </n-icon>
        </div>
      </transition>

      <transition name="fade-ui">
        <div v-show="uiVisible" class="top-bar">
          <n-button quaternary circle :focusable="false" @click="goBack">
            <template #icon>
              <n-icon>
                <ArrowBackOutline />
              </n-icon>
            </template>
          </n-button>

          <div class="top-title ellipsis">
            <span class="manga-name">{{ mangaName }}</span>
            <span class="divider-slash">/</span>
            <span class="chapter-name">{{ chapterName || '未选择章节' }}</span>
          </div>

          <n-button
            quaternary
            circle
            :focusable="false"
            @click="showSetting = true"
          >
            <template #icon>
              <n-icon>
                <SettingsOutline />
              </n-icon>
            </template>
          </n-button>
        </div>
      </transition>

      <transition name="fade-ui">
        <div v-show="uiVisible" class="bottom-bar">
          <div class="bottom-panel">
            <div class="zoom-group">
              <n-button
                quaternary
                size="small"
                class="zoom-btn"
                :focusable="false"
                @click="zoomOut"
              >
                <template #icon>
                  <n-icon>
                    <RemoveOutline />
                  </n-icon>
                </template>
              </n-button>

              <span class="zoom-value">{{ zoom }}%</span>

              <n-button
                quaternary
                size="small"
                class="zoom-btn"
                :focusable="false"
                @click="zoomIn"
              >
                <template #icon>
                  <n-icon>
                    <AddOutline />
                  </n-icon>
                </template>
              </n-button>
            </div>

            <div class="slider-container">
              <n-slider
                :min="0"
                :max="100"
                :step="0.1"
                :value="progressPercent"
                :disabled="maxDisplayPage <= 1"
                :tooltip="false"
                @update:value="onProgressSlide"
                @change="onProgressCommit"
              />
            </div>

            <div class="page-info">
              <span class="curr">{{ displayPage }}</span>
              <span class="sep">/</span>
              <span class="total">{{ maxDisplayPage }}</span>
            </div>
          </div>
        </div>
      </transition>

      <transition name="fade-ui">
        <div
          v-if="showSetting"
          class="setting-overlay"
          @click.self="showSetting = false"
        >
          <div class="glass-setting-card">
            <div class="glass-header">
              <div class="title-wrap">
                <n-icon size="18" color="#63e2b7">
                  <SettingsOutline />
                </n-icon>
                <span>阅读偏好</span>
              </div>

              <n-button
                quaternary
                circle
                size="small"
                @click="showSetting = false"
              >
                <template #icon>
                  <n-icon>
                    <CloseOutline />
                  </n-icon>
                </template>
              </n-button>
            </div>

            <div class="glass-body">
              <div class="setting-item">
                <span class="item-label">阅读模式</span>
                <div class="mini-cycle-select">
                  <n-button
                    secondary
                    :focusable="false"
                    class="mini-cycle-btn"
                    @click="cycleReadingMode(-1)"
                  >
                    ‹
                  </n-button>

                  <div class="mini-cycle-value">
                    {{ readingModeLabel }}
                  </div>

                  <n-button
                    secondary
                    :focusable="false"
                    class="mini-cycle-btn"
                    @click="cycleReadingMode(1)"
                  >
                    ›
                  </n-button>
                </div>
              </div>

              <div v-if="readingMode === 'paging'" class="setting-item">
                <span class="item-label">显示模式</span>
                <div class="mini-cycle-select">
                  <n-button
                    secondary
                    :focusable="false"
                    class="mini-cycle-btn"
                    @click="cyclePageMode(-1)"
                  >
                    ‹
                  </n-button>

                  <div class="mini-cycle-value">
                    {{ pageModeLabel }}
                  </div>

                  <n-button
                    secondary
                    :focusable="false"
                    class="mini-cycle-btn"
                    @click="cyclePageMode(1)"
                  >
                    ›
                  </n-button>
                </div>
              </div>

              <div v-if="readingMode === 'paging'" class="setting-item">
                <span class="item-label">翻页触发</span>
                <div class="mini-cycle-select">
                  <n-button
                    secondary
                    :focusable="false"
                    class="mini-cycle-btn"
                    @click="cycleTurnDirection(-1)"
                  >
                    ‹
                  </n-button>

                  <div class="mini-cycle-value">
                    {{ turnDirectionLabel }}
                  </div>

                  <n-button
                    secondary
                    :focusable="false"
                    class="mini-cycle-btn"
                    @click="cycleTurnDirection(1)"
                  >
                    ›
                  </n-button>
                </div>
              </div>

              <div class="glass-divider"></div>

              <div class="setting-item switch-row">
                <div class="label-with-desc">
                  <div class="label-main">
                    <span class="item-label">智能翻译</span>
                    <n-button
                      text
                      circle
                      size="small"
                      class="help-icon-btn"
                      :focusable="false"
                      @click.stop="openTranslationWorkbench"
                    >
                      <template #icon>
                        <n-icon size="16">
                          <HelpCircleOutline />
                        </n-icon>
                      </template>
                    </n-button>
                  </div>
                  <span class="item-desc">AI</span>
                </div>
                <n-switch v-model:value="aiTranslate" size="small" />
              </div>

              <div class="setting-item switch-row">
                <span class="item-label">始终显示控制栏</span>
                <n-switch v-model:value="alwaysShowUI" size="small" />
              </div>
            </div>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  AddOutline,
  AlertCircleOutline,
  ArrowBackOutline,
  ChevronBackOutline,
  ChevronForwardOutline,
  CloseOutline,
  HelpCircleOutline,
  ImagesOutline,
  RemoveOutline,
  SettingsOutline
} from '@vicons/ionicons5'
import ReaderTranslationOverlay from '../components/ReaderTranslationOverlay.vue'
import { useReaderController } from '../composables/useReaderController'

const {
  frameRef,
  readerRef,
  canvasRef,
  images,
  errorText,
  readingMode,
  pageMode,
  turnDirection,
  showSetting,
  aiTranslate,
  alwaysShowUI,
  uiVisible,
  isHoverRight,
  isHoveringUI,
  customCursorX,
  customCursorY,
  zoom,
  maxDisplayPage,
  displayPage,
  progressPercent,
  currentTranslation,
  currentPageBox,
  onMouseMove,
  onMouseLeave,
  onFrameClick,
  onProgressSlide,
  onProgressCommit,
  zoomIn,
  zoomOut,
  goBack,
  mangaName,
  chapterName,
  openTranslationWorkbench
} = useReaderController()

const readingModeLabel = computed(() =>
  readingMode.value === 'paging' ? '翻页' : '滚动'
)

const pageModeLabel = computed(() =>
  pageMode.value === 'single' ? '单页' : '双页'
)

const turnDirectionLabel = computed(() =>
  turnDirection.value === 'normal' ? '标准' : '日漫'
)

const cycleReadingMode = (_direction: -1 | 1) => {
  readingMode.value = readingMode.value === 'paging' ? 'scroll' : 'paging'
}

const cyclePageMode = (_direction: -1 | 1) => {
  pageMode.value = pageMode.value === 'single' ? 'double' : 'single'
}

const cycleTurnDirection = (_direction: -1 | 1) => {
  turnDirection.value = turnDirection.value === 'normal' ? 'japan' : 'normal'
}

void frameRef
void readerRef
void canvasRef
</script>

<style scoped>
.reader-shell {
  display: flex;
  justify-content: center;
  height: 100%;
  overflow: hidden;
  background: #08080a;
}

.reader-frame {
  position: relative;
  width: 100%;
  max-width: 1400px;
  height: 100%;
}

.reader-container {
  height: 100%;
  overflow: hidden;
  overflow-anchor: none;
  scrollbar-width: none;
  background-color: #0d0d0f;
}

.reader-container.paging-mode {
  cursor: none;
}

.reader-container::-webkit-scrollbar {
  display: none;
}

.canvas-wrap {
  width: 100%;
  height: 100%;
}

.reader-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.custom-cursor-indicator {
  position: absolute;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: rgba(255, 255, 255, 0.9);
  pointer-events: none;
  filter: drop-shadow(0 2px 12px rgba(0, 0, 0, 0.6));
  transform: translate(-50%, -50%);
  transition: opacity 0.2s;
}

.top-bar {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 14px;
  background: rgba(24, 24, 28, 0.7);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
}

.top-title {
  flex: 1;
  color: #888;
  font-size: 13px;
  letter-spacing: 0.3px;
  text-align: center;
}

.manga-name {
  color: #eee;
  font-weight: 500;
}

.divider-slash {
  margin: 0 10px;
  color: #333;
}

.bottom-bar {
  position: absolute;
  right: 0;
  bottom: 28px;
  left: 0;
  z-index: 100;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.bottom-panel {
  display: flex;
  align-items: center;
  gap: 14px;
  width: min(86vw, 760px);
  min-width: 340px;
  max-width: 760px;
  min-height: 56px;
  padding: 0 14px;
  pointer-events: auto;
  background: rgba(20, 20, 24, 0.72);
  backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.32);
}

.zoom-group {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 999px;
}

.zoom-btn {
  --n-padding: 0 !important;
  --n-icon-size: 12px !important;
  width: 24px;
  min-width: 24px;
  height: 24px;
  border-radius: 999px;
}

.zoom-value {
  min-width: 48px;
  color: #eafbf4;
  font-weight: 700;
  font-size: 12px;
  font-family: 'JetBrains Mono', monospace;
  text-align: center;
}

.slider-container {
  flex: 1;
  min-width: 0;
  margin-top: -1px;
  padding: 0 4px;
}

.page-info {
  min-width: 54px;
  color: #a5a5ab;
  font-size: 12px;
  font-family: 'Inter', sans-serif;
  text-align: right;
}

.page-info .curr {
  color: #ffffff;
  font-weight: 600;
}

.page-info .sep {
  margin: 0 4px;
  color: #555;
}

.setting-overlay {
  position: absolute;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(5, 5, 8, 0.45);
  backdrop-filter: blur(2px);
}

.glass-setting-card {
  width: 420px;
  overflow: hidden;
  color: #e0e0e0;
  background: rgba(32, 32, 38, 0.8);
  backdrop-filter: blur(30px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.8);
}

.glass-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.glass-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px 24px;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 32px;
  margin: 0;
}

.switch-row {
  align-items: center;
}

.label-with-desc {
  display: flex;
  flex-direction: column;
}

.label-main {
  display: flex;
  align-items: center;
  gap: 6px;
}

.help-icon-btn {
  --n-color-focus: transparent !important;
  --n-color-hover: transparent !important;
  --n-color-pressed: transparent !important;
  --n-ripple-color: transparent !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #7f7f88;
  vertical-align: middle;
  background: transparent !important;
  transform: translateY(1px);
}

.help-icon-btn:hover {
  color: #63e2b7;
}

.item-desc {
  margin-top: 2px;
  color: #666;
  font-size: 11px;
}

.item-label {
  color: #bbb;
  font-size: 13px;
}

.mini-cycle-select {
  display: grid;
  grid-template-columns: 28px minmax(0, 78px) 28px;
  align-items: center;
  gap: 6px;
  min-height: 28px;
}

.mini-cycle-btn {
  width: 28px;
  min-width: 28px;
  height: 28px;
  padding: 0 !important;
  border-radius: 8px;
}

.mini-cycle-value {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  overflow: hidden;
  box-sizing: border-box;
  padding: 0 8px;
  color: #f0f0f4;
  font-weight: 600;
  font-size: 12px;
  white-space: nowrap;
  text-align: center;
  text-overflow: ellipsis;
  background: #30303a;
  border-radius: 9px;
}

.glass-divider {
  height: 1px;
  margin: 0;
  background: rgba(255, 255, 255, 0.05);
}

.center-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  height: 100%;
  color: #555;
}

.fade-ui-enter-active,
.fade-ui-leave-active {
  transition:
    opacity 0.25s,
    transform 0.25s;
}

.fade-ui-enter-from,
.fade-ui-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.ellipsis {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>