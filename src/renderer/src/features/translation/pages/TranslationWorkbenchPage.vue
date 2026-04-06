<template>
  <div class="workbench-shell">
    <header class="workbench-titlebar">
      <div class="app-title">TRANSLATION WORKBENCH</div>

      <div class="window-controls">
        <div class="control-btn" @click="minimizeWorkbench">
          <n-icon size="16">
            <RemoveOutline />
          </n-icon>
        </div>

        <div class="control-btn disabled" title="窗口大小已固定">
          <n-icon size="14">
            <StopOutline />
          </n-icon>
        </div>

        <div class="control-btn close" @click="closeWorkbench">
          <n-icon size="18">
            <CloseOutline />
          </n-icon>
        </div>
      </div>
    </header>

    <div v-if="settings" class="workbench-body">
      <section class="panel-block">
        <div class="section-head">
          <div class="section-title">OCR Management</div>
        </div>

        <div class="provider-column">
          <div class="subgroup-row">
            <span class="subgroup-title">
              <span class="subgroup-title-text">Local OCR</span>
            </span>
          </div>

          <div
            v-for="provider in localOcrProviders"
            :key="provider.id"
            class="provider-card"
          >
            <div class="provider-head">
              <div class="provider-title-wrap">
                <div class="provider-name">{{ provider.name }}</div>
              </div>

              <div class="provider-head-right">
                <span
                  class="status-dot"
                  :class="statusClass(providerHealthMap[provider.id]?.status)"
                  :title="formatStatusText(providerHealthMap[provider.id]?.status)"
                ></span>

                <n-switch
                  :value="provider.enabled"
                  size="small"
                  @update:value="onOcrToggle(provider.id, $event)"
                />
              </div>
            </div>

            <div class="provider-grid">
              <label class="field-block">
                <span class="field-label">Priority</span>
                <n-input-number
                  v-model:value="provider.priority"
                  class="workbench-number"
                  :min="1"
                  :max="999"
                />
              </label>

              <label class="field-block wide-field">
                <span class="field-label">Python Path</span>
                <n-input
                  v-model:value="provider.commandPath"
                  class="workbench-input"
                  :bordered="false"
                  placeholder="Example:C:/Users/koiba/paddleocr-venv/Scripts/python.exe"
                />
              </label>

              <label class="field-block">
                <span class="field-label">Language</span>
                <n-input
                  v-model:value="provider.model"
                  class="workbench-input"
                  :bordered="false"
                  placeholder="Default:japan"
                />
              </label>
            </div>
          </div>

          <div class="subgroup-row">
            <span class="subgroup-title">
              <span class="subgroup-title-text">Online OCR</span>
            </span>
          </div>

          <div
            v-for="provider in onlineOcrProviders"
            :key="provider.id"
            class="provider-card"
          >
            <div class="provider-head">
              <div class="provider-title-wrap">
                <div class="provider-name">{{ provider.name }}</div>
              </div>

              <div class="provider-head-right">
                <span
                  class="status-dot"
                  :class="statusClass(providerHealthMap[provider.id]?.status)"
                  :title="formatStatusText(providerHealthMap[provider.id]?.status)"
                ></span>

                <n-switch
                  :value="provider.enabled"
                  size="small"
                  @update:value="onOcrToggle(provider.id, $event)"
                />
              </div>
            </div>

            <div class="provider-grid">
              <label class="field-block">
                <span class="field-label">Priority</span>
                <n-input-number
                  v-model:value="provider.priority"
                  class="workbench-number"
                  :min="1"
                  :max="999"
                />
              </label>

              <label class="field-block wide-field">
                <span class="field-label">Endpoint</span>
                <n-input
                  v-model:value="provider.endpoint"
                  class="workbench-input"
                  :bordered="false"
                  placeholder="Default:https://openapi.youdao.com/ocrapi"
                />
              </label>

              <label class="field-block">
                <span class="field-label">App ID</span>
                <n-input
                  v-model:value="provider.appId"
                  class="workbench-input"
                  :bordered="false"
                  placeholder="Youdao App ID"
                />
              </label>

              <label class="field-block wide-field">
                <span class="field-label">App Secret</span>
                <n-input
                  v-model:value="provider.appSecret"
                  class="workbench-input"
                  :bordered="false"
                  type="password"
                  show-password-on="click"
                />
              </label>

              <label class="field-block">
                <span class="field-label">Language</span>
                <n-input
                  v-model:value="provider.langType"
                  class="workbench-input"
                  :bordered="false"
                  placeholder="Example:ja/auto/zh-CHS"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      <section class="panel-block">
        <div class="section-head">
          <div class="section-title">LLM Management</div>
        </div>

        <div class="provider-column">
          <div
            v-for="provider in llmProviders"
            :key="provider.id"
            class="provider-card"
          >
            <div class="provider-head">
              <div class="provider-title-wrap">
                <div class="provider-name">{{ provider.name }}</div>
              </div>

              <div class="provider-head-right">
                <span
                  class="status-dot"
                  :class="statusClass(providerHealthMap[provider.id]?.status)"
                  :title="formatStatusText(providerHealthMap[provider.id]?.status)"
                ></span>

                <n-switch
                  :value="provider.enabled"
                  size="small"
                  @update:value="onLlmToggle(provider.id, $event)"
                />
              </div>
            </div>

            <div class="provider-grid">
              <label class="field-block">
                <span class="field-label">Priority</span>
                <n-input-number
                  v-model:value="provider.priority"
                  class="workbench-number"
                  :min="1"
                  :max="999"
                />
              </label>

              <label class="field-block wide-field">
                <span class="field-label">Base URL</span>
                <n-input
                  v-model:value="provider.baseUrl"
                  class="workbench-input"
                  :bordered="false"
                  placeholder="Enter compatible API endpoint"
                />
              </label>

              <label class="field-block">
                <span class="field-label">Model</span>
                <n-input
                  v-model:value="provider.model"
                  class="workbench-input"
                  :bordered="false"
                  placeholder="Enter model name"
                />
              </label>

              <label class="field-block wide-field">
                <span class="field-label">API Key</span>
                <n-input
                  v-model:value="provider.apiKey"
                  class="workbench-input"
                  :bordered="false"
                  type="password"
                  show-password-on="click"
                />
              </label>

              <label class="field-block">
                <span class="field-label">Timeout(ms)</span>
                <n-input-number
                  v-model:value="provider.timeoutMs"
                  class="workbench-number"
                  :min="3000"
                  :max="120000"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      <section class="panel-block">
        <div class="section-head">
          <div class="section-title">Translation Cache</div>
        </div>

        <div v-if="cacheStats" class="cache-layout">
          <div class="cache-card cache-column-card">
            <div class="cache-title">OCR Cache</div>
            <div class="cache-meta">
              {{ cacheStats.ocr.files }} files ·
              {{ formatBytes(cacheStats.ocr.bytes) }}
            </div>
            <div class="cache-path">{{ cacheStats.ocr.path }}</div>

            <div class="cache-actions">
              <n-button
                class="mono-btn cache-btn"
                size="small"
                :focusable="false"
                :bordered="false"
                @click="refreshCacheStats"
              >
                Refresh
              </n-button>

              <n-button
                class="mono-btn cache-btn"
                size="small"
                :focusable="false"
                :bordered="false"
                @click="clearCache('ocr')"
              >
                Clear
              </n-button>
            </div>
          </div>

          <div class="cache-card cache-column-card">
            <div class="cache-title">Translation Cache</div>
            <div class="cache-meta">
              {{ cacheStats.translation.files }} files ·
              {{ formatBytes(cacheStats.translation.bytes) }}
            </div>
            <div class="cache-path">{{ cacheStats.translation.path }}</div>

            <div class="cache-actions">
              <n-button
                class="mono-btn cache-btn"
                size="small"
                :focusable="false"
                :bordered="false"
                @click="refreshCacheStats"
              >
                Refresh
              </n-button>

              <n-button
                class="mono-btn cache-btn"
                size="small"
                :focusable="false"
                :bordered="false"
                @click="clearCache('translation')"
              >
                Clear
              </n-button>
            </div>
          </div>
        </div>
      </section>
    </div>

    <div v-else class="loading-state">
      <n-spin size="small" />
      <span>Loading translation workbench…</span>
    </div>

    <ContentToastHost />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  CloseOutline,
  RemoveOutline,
  StopOutline
} from '@vicons/ionicons5'
import type {
  TranslationCacheStats,
  TranslationProviderHealth,
  TranslationSettings
} from '../models'
import { translationService } from '../services/service'
import ContentToastHost from '../../../shared/feedback/ContentToastHost.vue'
import { useContentToast } from '../../../shared/feedback/contentToast'

const toast = useContentToast()
const settings = ref<TranslationSettings | null>(null)
const cacheStats = ref<TranslationCacheStats | null>(null)
const providerHealth = ref<TranslationProviderHealth[]>([])
const hydrating = ref(true)
const syncingFromServer = ref(false)
const saving = ref(false)
const queuedSave = ref(false)

let autosaveTimer: ReturnType<typeof setTimeout> | null = null

const providerHealthMap = computed<Record<string, TranslationProviderHealth>>(
  () => Object.fromEntries(providerHealth.value.map((item) => [item.id, item]))
)

const localOcrProviders = computed(() =>
  (settings.value?.ocrProviders ?? []).filter((item) => item.category === 'local')
)

const onlineOcrProviders = computed(() =>
  (settings.value?.ocrProviders ?? []).filter((item) => item.category === 'online')
)

const llmProviders = computed(() => settings.value?.llmProviders ?? [])

const cloneSettings = () =>
  JSON.parse(JSON.stringify(settings.value)) as TranslationSettings

const minimizeWorkbench = () => {
  window.windowAPI.minimize()
}

const closeWorkbench = async () => {
  await translationService.closeWorkbench()
}

const refreshHealth = async () => {
  providerHealth.value = await translationService.listProviderHealth()
}

const refreshCacheStats = async () => {
  cacheStats.value = await translationService.getCacheStats()
}

const loadWorkbench = async () => {
  hydrating.value = true
  settings.value = await translationService.getSettings()
  await Promise.all([refreshHealth(), refreshCacheStats()])
  hydrating.value = false
}

const persistSettings = async () => {
  if (!settings.value) return

  if (saving.value) {
    queuedSave.value = true
    return
  }

  saving.value = true

  try {
    do {
      queuedSave.value = false
      const payload = cloneSettings()
      syncingFromServer.value = true
      await translationService.updateSettings(payload)
      await refreshHealth()
      syncingFromServer.value = false
    } while (queuedSave.value)
  } catch (error) {
    syncingFromServer.value = false
    toast.error(error instanceof Error ? error.message : '保存失败')
  } finally {
    saving.value = false
  }
}

const schedulePersist = (immediate = false) => {
  if (hydrating.value || syncingFromServer.value || !settings.value) return

  if (autosaveTimer) {
    clearTimeout(autosaveTimer)
    autosaveTimer = null
  }

  if (immediate) {
    void persistSettings()
    return
  }

  autosaveTimer = setTimeout(() => {
    autosaveTimer = null
    void persistSettings()
  }, 450)
}

const onOcrToggle = (providerId: string, value: boolean) => {
  const provider = settings.value?.ocrProviders.find(
    (item) => item.id === providerId
  )
  if (!provider) return

  provider.enabled = value
  schedulePersist(true)
}

const onLlmToggle = (providerId: string, value: boolean) => {
  const provider = settings.value?.llmProviders.find(
    (item) => item.id === providerId
  )
  if (!provider) return

  provider.enabled = value
  schedulePersist(true)
}

const clearCache = async (target: 'ocr' | 'translation') => {
  try {
    cacheStats.value = await translationService.clearCache(target)
    toast.success('缓存已清理')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '清理缓存失败')
  }
}

const statusClass = (status?: string) => {
  if (status === 'ready') return 'is-ready'
  if (status === 'needs_config') return 'is-warning'
  if (status === 'error') return 'is-error'
  return 'is-default'
}

const formatStatusText = (status?: string) => {
  if (status === 'ready') return 'Ready'
  if (status === 'needs_config') return 'Needs Config'
  if (status === 'error') return 'Error'
  return 'Unknown'
}

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

watch(
  settings,
  () => {
    if (hydrating.value || syncingFromServer.value || !settings.value) return
    schedulePersist(false)
  },
  { deep: true }
)

onMounted(() => {
  loadWorkbench().catch((error) => {
    toast.error(error instanceof Error ? error.message : '翻译工作台加载失败')
  })
})

onBeforeUnmount(() => {
  if (autosaveTimer) clearTimeout(autosaveTimer)
})
</script>

<style scoped>
.workbench-shell {
  --page-gap: 16px;
  --block-gap: 12px;
  --card-gap: 12px;
  --field-gap: 6px;
  --panel-width: 620px;
  --inner-card-width: 560px;
  --panel-padding: 16px;
  --card-padding: 16px;

  position: relative;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: #0f1117;
  color: #e0e0e0;
  font-family:
    'Segoe UI',
    'Microsoft YaHei UI',
    'Microsoft YaHei',
    'PingFang SC',
    'Noto Sans SC',
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.workbench-titlebar {
  box-sizing: border-box;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 32px;
  padding-left: 16px;
  border-bottom: 1px solid #1e1e24;
  background: #18181c;
  -webkit-app-region: drag;
}

.app-title {
  color: #aaa;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1px;
}

.window-controls {
  display: flex;
  height: 100%;
  -webkit-app-region: no-drag;
}

.control-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 32px;
  color: #fff;
  cursor: pointer;
  transition: background 0.2s;
}

.control-btn:hover {
  background-color: #333;
}

.control-btn.close:hover {
  background-color: #e81123;
}

.control-btn.disabled {
  opacity: 0.4;
  cursor: not-allowed;
  pointer-events: none;
}

.control-btn.disabled:hover {
  background-color: transparent;
}

.workbench-body {
  box-sizing: border-box;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  gap: var(--page-gap);
  margin-top: 12px;
  margin-bottom: 12px;
  padding-left: 18px;
  padding-right: 18px;
  scrollbar-width: thin;
  scrollbar-color: #2a2a32 transparent;
  scrollbar-gutter: stable;
}

.workbench-body::-webkit-scrollbar {
  width: 4px;
}

.workbench-body::-webkit-scrollbar-track {
  background: transparent;
}

.workbench-body::-webkit-scrollbar-thumb {
  border-radius: 2px;
  background: #2a2a32;
}

.panel-block {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: min(100%, var(--panel-width));
  gap: var(--block-gap);
  padding: var(--panel-padding);
  border: none;
  border-radius: 12px;
  background-color: #171a22;
  box-shadow: 0 12px 24px -12px rgba(0, 0, 0, 0.32);
}

.section-head,
.provider-column,
.cache-layout {
  box-sizing: border-box;
  width: 100%;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--block-gap);
}

.section-title {
  color: #f0f0f0;
  font-size: 15px;
  font-weight: 600;
}

.provider-column {
  display: flex;
  flex-direction: column;
  gap: var(--block-gap);
}

.subgroup-row,
.provider-card,
.cache-card {
  box-sizing: border-box;
  width: min(100%, var(--inner-card-width));
  margin: 0 auto;
}

.subgroup-row {
  display: flex;
  align-items: center;
}

.subgroup-title {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 10px;
  border-radius: 4px;
  background-color: #232734;
  color: #f4f4f6;
  font-size: 13px;
  font-weight: 500;
}

.subgroup-title-text {
  display: block;
  transform: translateY(-1px);
}

.provider-card,
.cache-card {
  display: flex;
  flex-direction: column;
  gap: var(--card-gap);
  padding: var(--card-padding);
  border: none;
  border-radius: 10px;
  background-color: #1d212b;
}

.provider-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--card-gap);
}

.provider-title-wrap {
  min-width: 0;
}

.provider-head-right {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
}

.provider-name {
  color: #f4f4f6;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
}

.status-dot {
  flex-shrink: 0;
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 999px;
  box-shadow: 0 0 0 3px transparent;
}

.status-dot.is-default {
  background: #9098aa;
  box-shadow: 0 0 0 3px rgba(144, 152, 170, 0.12);
}

.status-dot.is-ready {
  background: #63e2b7;
  box-shadow: 0 0 0 3px rgba(99, 226, 183, 0.12);
}

.status-dot.is-warning {
  background: #e8cf74;
  box-shadow: 0 0 0 3px rgba(232, 207, 116, 0.12);
}

.status-dot.is-error {
  background: #ff8f8f;
  box-shadow: 0 0 0 3px rgba(255, 143, 143, 0.12);
}

.provider-grid {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: var(--card-gap);
}

.field-block {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  gap: var(--field-gap);
}

.field-label {
  color: #8d909a;
  font-size: 12px;
}

.cache-layout {
  display: flex;
  flex-direction: column;
  gap: var(--block-gap);
}

.cache-column-card {
  min-width: 0;
  min-height: 128px;
}

.cache-title {
  color: #f2f2f4;
  font-size: 14px;
  font-weight: 600;
}

.cache-meta {
  color: #dbe2f0;
  font-size: 13px;
}

.cache-path {
  color: #8d95a8;
  font-size: 12px;
  line-height: 1.5;
  word-break: break-all;
}

.cache-actions {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: min(100%, 360px);
  gap: 12px;
  margin-top: auto;
  margin-left: auto;
  margin-right: auto;
}

.cache-actions .cache-btn {
  width: 120px;
  min-width: 120px;
  padding: 0 12px;
}

.loading-state {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #a7adbb;
}

:deep(.mono-btn.n-button) {
  --n-border: 1px solid #3a4150 !important;
  --n-border-hover: 1px solid #495264 !important;
  --n-border-pressed: 1px solid #495264 !important;
  --n-border-focus: 1px solid #495264 !important;
  --n-color: #2a303b !important;
  --n-color-hover: #343b48 !important;
  --n-color-pressed: #343b48 !important;
  --n-color-focus: #343b48 !important;
  --n-text-color: #eceef2 !important;
  --n-text-color-hover: #ffffff !important;
  --n-text-color-pressed: #ffffff !important;
  --n-text-color-focus: #ffffff !important;
  --n-ripple-color: transparent !important;
  --n-box-shadow-focus: none !important;
  height: 32px;
  border-radius: 6px;
  box-shadow: none !important;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease;
}

:deep(.mono-btn.n-button:hover) {
  box-shadow: none !important;
}

:deep(.mono-btn.n-button .n-button__content) {
  justify-content: center;
  transform: translateY(-1px);
}

:deep(.workbench-input.n-input),
:deep(.workbench-input.n-input:hover),
:deep(.workbench-input.n-input:focus-within),
:deep(.workbench-input.n-input.n-input--focus),
:deep(.workbench-input.n-input.n-input--stateful),
:deep(.workbench-number.n-input-number),
:deep(.workbench-number.n-input-number:hover),
:deep(.workbench-number.n-input-number:focus-within),
:deep(.workbench-number.n-input-number.n-input-number--focus) {
  --n-border: none !important;
  --n-border-hover: none !important;
  --n-border-focus: none !important;
  --n-border-pressed: none !important;
  --n-box-shadow-focus: none !important;
  --n-box-shadow-hover: none !important;
  --n-box-shadow-active: none !important;
  --n-caret-color: #63e2b7 !important;
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  border: none !important;
  border-radius: 6px;
  outline: none !important;
  background-color: #12151c !important;
  box-shadow: none !important;
  transition: background-color 0.2s ease;
}

:deep(.workbench-input.n-input:hover),
:deep(.workbench-input.n-input:focus-within),
:deep(.workbench-input.n-input.n-input--focus),
:deep(.workbench-input.n-input.n-input--stateful),
:deep(.workbench-number.n-input-number:hover),
:deep(.workbench-number.n-input-number:focus-within),
:deep(.workbench-number.n-input-number.n-input-number--focus) {
  background-color: #171b23 !important;
}

:deep(.workbench-input .n-input-wrapper),
:deep(.workbench-number .n-input-wrapper) {
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}

:deep(.workbench-input .n-base-selection-label),
:deep(.workbench-input .n-base-selection-input),
:deep(.workbench-number .n-base-selection-label),
:deep(.workbench-number .n-base-selection-input) {
  --n-caret-color: #63e2b7 !important;
}

:deep(.workbench-input .n-input__border),
:deep(.workbench-input .n-input__state-border),
:deep(.workbench-number .n-input__border),
:deep(.workbench-number .n-input__state-border),
:deep(.workbench-number .n-input-number-border),
:deep(.workbench-number .n-input-number-state-border) {
  display: none !important;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}

:deep(.workbench-input input),
:deep(.workbench-number input),
:deep(.workbench-input textarea),
:deep(.workbench-number textarea),
:deep(.workbench-input .n-input__input-el),
:deep(.workbench-number .n-input__input-el) {
  color: #e0e0e0 !important;
  caret-color: #63e2b7 !important;
  font-size: 14px;
}

:deep(.workbench-number .n-input-number-button) {
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
}

:deep(.workbench-number .n-input-number-button:hover) {
  background: rgba(255, 255, 255, 0.06) !important;
}

:deep(.n-switch) {
  --n-box-shadow-focus: none !important;
}

@media (max-width: 760px) {
  .workbench-shell {
    --panel-width: 100%;
    --inner-card-width: 100%;
  }

  .workbench-body {
    padding-left: 12px;
    padding-right: 12px;
  }

  .cache-actions {
    width: 100%;
  }
}
</style>