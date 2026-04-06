<template>
  <div class="settings-container" @click.self="handleBlankClick">
    <div class="settings-body" @click.self="handleBlankClick">
      <div class="setting-list">
        <LibraryPathSection
          :library-path="libraryPath"
          @pick="pickLibraryPath"
          @clear="clearLibraryPath"
        />

        <CorsSection
          ref="corsSectionRef"
          :new-origin="newOrigin"
          :cors-origins="corsOrigins"
          @update:new-origin="newOrigin = $event"
          @add-origin="addOrigin"
          @remove-origin="removeOrigin"
        />

        <ScriptSection
          ref="scriptSectionRef"
          :scripts="scripts"
          @import-script="importScript"
          @remove-script="removeScript"
          @toggle-enabled="toggleEnabled"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import CorsSection from '../components/CorsSection.vue'
import LibraryPathSection from '../components/LibraryPathSection.vue'
import ScriptSection from '../components/ScriptSection.vue'
import { useScrollbarCompensation } from '../composables/useScrollbarCompensation'
import { useSettingsController } from '../composables/useSettingsController'

type CorsSectionExpose = {
  getBodyEl: () => HTMLElement | null
  scrollTop: () => void
}

type ScriptSectionExpose = {
  getBodyEl: () => HTMLElement | null
  getWrapEl: () => HTMLElement | null
  scrollTop: () => void
}

const corsSectionRef = ref<CorsSectionExpose | null>(null)
const scriptSectionRef = ref<ScriptSectionExpose | null>(null)

const { measure } = useScrollbarCompensation({
  getBodyEl: () => scriptSectionRef.value?.getBodyEl() ?? null,
  getWrapEl: () => scriptSectionRef.value?.getWrapEl() ?? null
})

const {
  libraryPath,
  scripts,
  corsOrigins,
  newOrigin,
  loadSettings,
  clearLibraryPath,
  pickLibraryPath,
  addOrigin,
  removeOrigin,
  refreshScripts,
  importScript,
  removeScript,
  toggleEnabled
} = useSettingsController({
  getScriptsBodyEl: () => scriptSectionRef.value?.getBodyEl() ?? null,
  onAfterScriptsChanged: measure
})

const handleBlankClick = () => {
  scriptSectionRef.value?.scrollTop()
  corsSectionRef.value?.scrollTop()
}

onMounted(async () => {
  await loadSettings()
  await refreshScripts({ resetScroll: true })
  await nextTick()
  measure()
})
</script>

<style scoped>
.settings-container { height: 100%; display: flex; flex-direction: column; background-color: #101014; color: #e0e0e0; overflow: hidden; }
.settings-body { flex: 1; display: flex; flex-direction: column; padding: 0 40px; box-sizing: border-box; overflow: hidden; justify-content: center; }
.setting-list { display: flex; flex-direction: column; gap: 20px; max-width: 960px; width: 100%; margin: 0 auto; }

:deep(.setting-group) { display: flex; flex-direction: column; gap: 12px; flex-shrink: 0; }
:deep(.flex-fill) { flex: 1; min-height: 0; }
:deep(.w-full) { width: 100%; }
:deep(.spacer) { flex: 1; }

:deep(.group-header) { display: flex; flex-direction: column; justify-content: center; }
:deep(.title-wrapper) { display: flex; align-items: center; gap: 12px; }
:deep(.title-actions) { display: flex; gap: 12px; }
:deep(.icon-box) { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
:deep(.group-title) { margin: 0; font-size: 16px; font-weight: 500; color: #f0f0f0; }
:deep(.group-content) { display: flex; flex-direction: column; gap: 12px; padding-left: 4px; }
:deep(.table-wrapper) { margin-top: 4px; --sbw: 0px; }
:deep(.input-row) { display: flex; gap: 8px; align-items: center; }
:deep(.action-btn) { width: 88px; justify-content: center; }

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
:deep(.custom-input.n-input.n-input--stateful) { background-color: #252529 !important; }
:deep(.custom-input .n-input__border),
:deep(.custom-input .n-input__state-border) { display: none !important; box-shadow: none !important; }
:deep(.custom-input input),
:deep(.custom-input textarea) { caret-color: #ddd !important; color: #ddd !important; font-size: 13px; }
:deep(.library-path-input input) { text-overflow: ellipsis; overflow: hidden; white-space: nowrap; }

:deep(.cors-input-wrapper) { display: flex; gap: 8px; align-items: center; }
:deep(.cors-list-container) { display: flex; flex-direction: column; background-color: #141417; border: 1px solid #1e1e24; border-radius: 6px; height: 144px; overflow-y: scroll; scrollbar-width: thin; scrollbar-color: #2a2a2f transparent; }
:deep(.cors-list-container::-webkit-scrollbar) { width: 6px; }
:deep(.cors-list-container::-webkit-scrollbar-track) { margin: 0; background: transparent; }
:deep(.cors-list-container::-webkit-scrollbar-thumb) { background: #2a2a2f; border-radius: 3px; }
:deep(.cors-empty) { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #666; font-size: 12px; gap: 8px; height: 100%; }
:deep(.cors-list) { display: flex; flex-direction: column; }
:deep(.cors-item) { display: flex; justify-content: space-between; align-items: center; height: 48px; box-sizing: border-box; padding: 0 12px 0 16px; border-bottom: 1px solid #1e1e24; transition: background-color 0.2s; flex-shrink: 0; }
:deep(.cors-item:last-child) { border-bottom: none; }
:deep(.cors-item:hover) { background-color: #1a1a20; }
:deep(.cors-item-content) { display: flex; align-items: center; gap: 10px; overflow: hidden; flex: 1; margin-right: 10px; }
:deep(.cors-text) { font-size: 13px; color: #ccc; font-family: inherit; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
:deep(.cors-actions) { flex-shrink: 0; display: flex; align-items: center; }

:deep(.data-table) {
  display: flex; flex-direction: column; background-color: #141417; border: 1px solid #1e1e24; border-radius: 6px; overflow: hidden;
  --w-status: 64px; --w-name: 320px; --w-version: 96px; --w-author: 336px; --w-action: 48px; --col-gap: 10px;
  --cols: var(--w-status) var(--w-name) var(--w-version) var(--w-author) var(--w-action);
}
:deep(.table-header) { display: grid; grid-template-columns: var(--cols) var(--sbw); column-gap: var(--col-gap); align-items: center; flex-shrink: 0; height: 36px; font-size: 12px; color: #666; border-bottom: 1px solid #1e1e24; user-select: none; background-color: #1a1a20; padding: 0 12px; box-sizing: border-box; }
:deep(.table-body) { height: 288px; overflow-y: scroll; overflow-x: hidden; display: flex; flex-direction: column; scrollbar-width: thin; scrollbar-color: #2a2a2f transparent; }
:deep(.table-body::-webkit-scrollbar) { width: 6px; }
:deep(.table-body::-webkit-scrollbar-track) { margin: 0; background: transparent; }
:deep(.table-body::-webkit-scrollbar-thumb) { background: #2a2a2f; border-radius: 3px; }
:deep(.table-row) { display: grid; grid-template-columns: var(--cols); column-gap: var(--col-gap); align-items: center; width: 100%; min-width: 0; height: 48px; box-sizing: border-box; border-bottom: 1px solid #1e1e24; transition: background-color 0.2s; flex-shrink: 0; padding: 0 12px; }
:deep(.table-row:last-child) { border-bottom: none; }
:deep(.table-row:hover) { background-color: #1a1a20; }
:deep(.table-header > *), :deep(.table-row > *) { min-width: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; box-sizing: border-box; }
:deep(.table-header > *) { letter-spacing: 0.2px; }
:deep(.col-action), :deep(.table-header .col-action) { justify-content: flex-end; }
:deep(.cell-text), :deep(.cell-subtext) { min-width: 0; max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
:deep(.cell-text) { font-size: 13px; color: #ccc; }
:deep(.cell-subtext) { font-size: 12px; color: #888; }
:deep(.table-empty) { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #555; font-size: 12px; gap: 12px; height: 100%; }
:deep(.table-empty p) { margin: 0; }
:deep(.scrollbar-spacer) { width: var(--sbw); }
</style>