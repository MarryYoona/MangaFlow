<template>
  <div class="page-container" @click.self="handleBlankClick">
    <div class="page-body" @click.self="handleBlankClick">
      <div class="page-content" @click.self="handleBlankClick">
        <div class="page-grid" @click.self="handleBlankClick">
          <div class="workspace-top">
            <WorkspaceControlsSection
              :workspace-id="workspaceId"
              :engine-id="engineId"
              :site-url="siteUrl"
              :loading-initialize="loadingInitialize"
              @update:site-url="siteUrl = $event"
              @go="onGo"
              @initialize-workspace="onInitializeWorkspace"
              @attach-active-webview="onAttachActiveWebview"
              @release-workspace="onReleaseWorkspace"
            />
          </div>

          <div class="right-top">
            <ExtractSection
              :save-name="saveName"
              :workspace-id="workspaceId"
              :downloading="downloading"
              @update:save-name="saveName = $event"
              @capture-page-snapshot="onCapturePageSnapshotAndSuggestName"
              @extract-and-download="onExtractAndDownload"
            />
          </div>

          <div class="workspace-bottom">
            <WorkspaceWebviewSection
              ref="workspaceWebviewRef"
              :webview-src="webviewSrc"
              :preload-url="webviewPreloadUrl"
              @runtime-message="onWebviewRuntimeMessage"
            />
          </div>

          <div class="right-bottom">
            <LogSection
              ref="logSectionRef"
              :status="status"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ExtractSection from '../components/ExtractSection.vue'
import LogSection from '../components/LogSection.vue'
import WorkspaceControlsSection from '../components/WorkspaceControlsSection.vue'
import WorkspaceWebviewSection from '../components/WorkspaceWebviewSection.vue'
import type {
  LogSectionExpose,
  WorkspaceWebviewSectionExpose
} from '../models'
import { useSearchController } from '../composables/useSearchController'

const workspaceWebviewRef = ref<WorkspaceWebviewSectionExpose | null>(null)
const logSectionRef = ref<LogSectionExpose | null>(null)

const {
  siteUrl,
  webviewSrc,
  webviewPreloadUrl,
  workspaceId,
  engineId,
  saveName,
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
} = useSearchController({
  getWebview: () => workspaceWebviewRef.value?.getWebview() ?? null,
  isWebviewReady: () => workspaceWebviewRef.value?.isReady?.() ?? false
})

const handleBlankClick = async () => {
  await workspaceWebviewRef.value?.scrollTopLeft?.()
  logSectionRef.value?.scrollTop?.()
}

onMounted(async () => {
  await loadLibraryPath()
  await loadWebviewPreloadUrl()
})
</script>

<style scoped>
:global(html),
:global(body),
:global(#app),
:global(:root) {
  margin: 0;
  padding: 0;
  height: 100%;
  overflow: hidden;
}

.page-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #101014;
  color: #e0e0e0;
  overflow: hidden;
}

.page-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 24px;
  box-sizing: border-box;
  overflow: hidden;
}

.page-content {
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow: hidden;
}

.page-grid {
  height: 100%;
  min-height: 0;
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(320px, 32vw, 440px);
  grid-template-rows: auto minmax(0, 1fr);
  column-gap: 24px;
  row-gap: 24px;
  align-items: stretch;
}

.workspace-top,
.right-top,
.workspace-bottom,
.right-bottom {
  min-width: 0;
  min-height: 0;
}

.workspace-bottom,
.right-bottom {
  display: flex;
}

.workspace-bottom > *,
.right-bottom > * {
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.right-top {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

:deep(.setting-group) {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

:deep(.flex-fill) {
  flex: 1;
  min-height: 0;
}

:deep(.w-full) {
  width: 100%;
}

:deep(.spacer) {
  display: none;
}

:deep(.group-header) {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

:deep(.title-wrapper.has-session) {
  display: grid;
  grid-template-columns: auto 1fr auto 1fr auto 1fr auto;
  align-items: center;
  gap: 0;
  min-width: 0;
}

:deep(.title-wrapper.no-session),
:deep(.title-wrapper.simple-title) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
}

:deep(.title-left) {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

:deep(.session-tag) {
  grid-column: 3;
}

:deep(.engine-tag) {
  grid-column: 5;
}

:deep(.title-actions) {
  grid-column: 7;
  display: flex;
  gap: 8px;
  justify-self: end;
}

:deep(.icon-box) {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.group-title) {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: #f0f0f0;
  letter-spacing: 0.5px;
}

:deep(.group-content) {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-left: 4px;
  min-height: 0;
}

:deep(.input-row) {
  display: flex;
  gap: 8px;
  align-items: center;
}

:deep(.tag) {
  display: grid;
  grid-template-columns: 14px minmax(0, 1fr);
  align-items: center;
  column-gap: 6px;
  width: 120px;
  height: 28px;
  border-radius: 4px;
  padding: 0 8px;
  background: #1a1a20;
  border: 1px solid transparent;
  color: #888;
  box-sizing: border-box;
  min-width: 0;
}

:deep(.tag .n-icon) {
  justify-self: start;
}

:deep(.tag-text) {
  display: block;
  width: 100%;
  min-width: 0;
  font-size: 11px;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1;
}

:deep(.custom-input.n-input) {
  --n-border: 1px solid transparent !important;
  --n-border-hover: 1px solid transparent !important;
  --n-border-focus: 1px solid transparent !important;
  --n-box-shadow-focus: none !important;
  background-color: #18181c !important;
  transition: background-color 0.2s;
  border-radius: 6px;
}

:deep(.custom-input.n-input:hover),
:deep(.custom-input.n-input.n-input--focus),
:deep(.custom-input.n-input.n-input--stateful) {
  background-color: #252529 !important;
}

:deep(.custom-input .n-input__border),
:deep(.custom-input .n-input__state-border) {
  display: none !important;
  box-shadow: none !important;
}

:deep(.custom-input input) {
  caret-color: #ddd !important;
  color: #ddd !important;
  font-size: 13px;
}

:deep(.action-icon-btn) {
  width: 34px !important;
  height: 34px !important;
  padding: 0 !important;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
}

:deep(.webview-wrapper) {
  flex: 1;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  border: 1px solid #1e1e24;
  border-radius: 6px;
  overflow: hidden;
  background-color: #141417;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

:deep(.wv) {
  flex: 1;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  border: none;
}
</style>