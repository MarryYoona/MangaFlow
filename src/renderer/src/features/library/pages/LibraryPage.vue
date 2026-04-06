<template>
  <div class="library-container">
    <div class="fixed-top-area">
      <div class="toolbar-header">
        <div class="nav-controls">
          <n-button
            quaternary
            circle
            size="medium"
            :disabled="!store.canGoBack"
            :focusable="false"
            @click="store.goBack"
          >
            <template #icon>
              <n-icon><ArrowBack /></n-icon>
            </template>
          </n-button>

          <n-button
            quaternary
            circle
            size="medium"
            :disabled="!store.canGoForward"
            :focusable="false"
            @click="store.goForward"
          >
            <template #icon>
              <n-icon><ArrowForward /></n-icon>
            </template>
          </n-button>

          <n-button
            quaternary
            circle
            size="medium"
            :focusable="false"
            @click="store.refresh"
          >
            <template #icon>
              <n-icon><RefreshOutline /></n-icon>
            </template>
          </n-button>
        </div>

        <div
          class="address-bar-wrapper"
          :class="{ disabled: store.isSearching }"
        >
          <div class="address-bar">
            <n-icon size="16" color="#63e2b7">
              <FolderOpenOutline />
            </n-icon>
            <input
              v-model="tempPath"
              class="path-input ellipsis"
              :disabled="store.isSearching"
              @keyup.enter="handlePathEnter"
              @focus="handlePathFocus"
              @blur="handlePathBlur"
            />
          </div>
        </div>

        <div class="search-bar">
          <n-input
            v-model:value="store.searchQuery"
            placeholder="搜索"
            size="small"
            clearable
            class="custom-search"
            @keyup.enter="store.performSearch"
          >
            <template #prefix>
              <n-icon><SearchOutline /></n-icon>
            </template>
          </n-input>
        </div>
      </div>

      <div class="action-bar">
        <div v-if="!store.isSearching" class="action-group">
          <n-button
            quaternary
            :focusable="false"
            @click="store.createNewFolder"
          >
            <template #icon>
              <n-icon size="20" color="#63e2b7">
                <AddCircleOutline />
              </n-icon>
            </template>
            <span style="margin-left: 4px">新建</span>
          </n-button>
        </div>

        <div v-if="!store.isSearching" class="divider"></div>

        <div class="action-group">
          <n-button
            quaternary
            size="small"
            :disabled="store.selectedPaths.size !== 1"
            :focusable="false"
            @click="triggerRename"
          >
            <template #icon>
              <n-icon size="18"><CreateOutline /></n-icon>
            </template>
          </n-button>

          <n-button
            quaternary
            size="small"
            :disabled="store.selectedPaths.size === 0"
            :focusable="false"
            @click="store.cut"
          >
            <template #icon>
              <n-icon size="18"><CutOutline /></n-icon>
            </template>
          </n-button>

          <n-button
            quaternary
            size="small"
            :disabled="store.selectedPaths.size === 0"
            :focusable="false"
            @click="store.copy"
          >
            <template #icon>
              <n-icon size="18"><CopyOutline /></n-icon>
            </template>
          </n-button>

          <n-button
            quaternary
            size="small"
            :disabled="!store.clipboard || store.isSearching"
            :focusable="false"
            @click="store.paste"
          >
            <template #icon>
              <n-icon size="18"><ClipboardOutline /></n-icon>
            </template>
          </n-button>

          <n-button
            quaternary
            size="small"
            :disabled="store.selectedPaths.size === 0"
            :focusable="false"
            @click="store.deleteSelection"
          >
            <template #icon>
              <n-icon size="18" color="#e88080">
                <TrashOutline />
              </n-icon>
            </template>
          </n-button>
        </div>

        <div class="divider"></div>

        <div class="action-group right-switches">
          <div class="icon-switch-group">
            <n-button
              secondary
              class="action-icon-btn toggle-action-btn"
              :class="{ active: store.sortOrder === 'asc' }"
              :focusable="false"
              @click="store.sortOrder = 'asc'"
            >
              <template #icon>
                <n-icon><ArrowUpOutline /></n-icon>
              </template>
            </n-button>

            <n-button
              secondary
              class="action-icon-btn toggle-action-btn"
              :class="{ active: store.sortOrder === 'desc' }"
              :focusable="false"
              @click="store.sortOrder = 'desc'"
            >
              <template #icon>
                <n-icon><ArrowDownOutline /></n-icon>
              </template>
            </n-button>
          </div>

          <div class="icon-switch-group">
            <n-button
              secondary
              class="action-icon-btn toggle-action-btn"
              :class="{ active: store.viewMode === 'list' }"
              :focusable="false"
              @click="store.viewMode = 'list'"
            >
              <template #icon>
                <n-icon><ListOutline /></n-icon>
              </template>
            </n-button>

            <n-button
              secondary
              class="action-icon-btn toggle-action-btn"
              :class="{ active: store.viewMode === 'grid' }"
              :focusable="false"
              @click="store.viewMode = 'grid'"
            >
              <template #icon>
                <n-icon><GridOutline /></n-icon>
              </template>
            </n-button>
          </div>
        </div>
      </div>
    </div>

    <div
      class="file-content"
      :class="{ empty: store.sortedFiles.length === 0 }"
      @click="store.selectedPaths.clear()"
    >
      <n-spin :show="store.loading" class="spin-wrap">
        <div v-if="store.sortedFiles.length === 0" class="empty-state">
          <n-icon size="48" color="#333">
            <FolderOpenOutline />
          </n-icon>
          <p class="ellipsis" style="max-width: 80%">
            {{ store.searchQuery ? '未找到相关漫画文件夹' : '此文件夹为空' }}
          </p>
        </div>

        <div v-else-if="store.viewMode === 'grid'" class="grid-view">
          <div
            v-for="file in store.sortedFiles"
            :key="file.path"
            class="file-item-grid"
            :class="{
              selected: store.selectedPaths.has(file.path),
              cut:
                store.clipboard?.type === 'cut' &&
                store.clipboard.paths.includes(file.path)
            }"
            @click.stop="handleClick(file, $event)"
            @dblclick="handleDblClick(file)"
          >
            <div class="icon-wrapper">
              <n-icon
                v-if="file.isDirectory"
                size="64"
                :color="file.isMangaFolder ? '#ffdeab' : '#EAC282'"
              >
                <FolderOpenOutline v-if="file.isMangaFolder" />
                <Folder v-else />
              </n-icon>
              <n-icon v-else size="64" color="#61afef">
                <ImageOutline />
              </n-icon>
            </div>

            <div class="name-wrapper">
              <input
                v-if="store.renamingPath === file.path"
                v-model="store.renameTempName"
                v-focus
                class="rename-input"
                @blur="store.commitRename"
                @keyup.enter="store.commitRename"
                @keyup.esc="store.cancelRename"
                @click.stop
              />
              <span v-else class="file-name ellipsis">{{ file.name }}</span>
            </div>
          </div>
        </div>

        <div v-else class="list-view">
          <div
            v-for="file in store.sortedFiles"
            :key="file.path"
            class="file-item-list"
            :class="{
              selected: store.selectedPaths.has(file.path),
              cut:
                store.clipboard?.type === 'cut' &&
                store.clipboard.paths.includes(file.path)
            }"
            @click.stop="handleClick(file, $event)"
            @dblclick="handleDblClick(file)"
          >
            <div
              class="list-name ellipsis"
              style="
                flex: 4;
                display: flex;
                align-items: center;
                gap: 12px;
                min-width: 0;
              "
            >
              <n-icon
                size="24"
                style="flex-shrink: 0"
                :color="
                  file.isDirectory
                    ? file.isMangaFolder
                      ? '#ffdeab'
                      : '#EAC282'
                    : '#61afef'
                "
              >
                <FolderOpenOutline
                  v-if="file.isDirectory && file.isMangaFolder"
                />
                <Folder v-else-if="file.isDirectory" />
                <ImageOutline v-else />
              </n-icon>

              <input
                v-if="store.renamingPath === file.path"
                v-model="store.renameTempName"
                v-focus
                class="rename-input-list"
                @blur="store.commitRename"
                @keyup.enter="store.commitRename"
                @keyup.esc="store.cancelRename"
                @click.stop
              />
              <span v-else class="ellipsis">{{ file.name }}</span>
            </div>

            <div
              class="ellipsis"
              style="flex: 2; color: #666; font-size: 13px; margin-left: 10px"
            >
              {{
                file.createdAt ? new Date(file.createdAt).toLocaleString() : ''
              }}
            </div>
          </div>
        </div>
      </n-spin>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onActivated, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  AddCircleOutline,
  ArrowBack,
  ArrowDownOutline,
  ArrowForward,
  ArrowUpOutline,
  ClipboardOutline,
  CopyOutline,
  CreateOutline,
  CutOutline,
  Folder,
  FolderOpenOutline,
  GridOutline,
  ImageOutline,
  ListOutline,
  RefreshOutline,
  SearchOutline,
  TrashOutline
} from '@vicons/ionicons5'
import { fileService } from '../../../shared/services/service'
import { buildMangaDetailRoute } from '../../../shared/routing'
import { useLibraryExplorerStore } from '../store/store'

const store = useLibraryExplorerStore()
const router = useRouter()
const tempPath = ref('')

const vFocus = {
  mounted: (el: HTMLInputElement) => {
    el.focus()
    const dotIndex = el.value.lastIndexOf('.')

    if (dotIndex > 0) {
      el.setSelectionRange(0, dotIndex)
    } else {
      el.select()
    }
  }
}

const handlePathEnter = () => {
  store.navigateTo(tempPath.value)
}

const handlePathFocus = (e: FocusEvent) => {
  ;(e.target as HTMLInputElement).select()
}

const handlePathBlur = () => {
  tempPath.value = store.currentPath || ''
}

const handleDblClick = (file: any) => {
  if (store.renamingPath === file.path) return

  if (file.isDirectory) {
    if (file.isMangaFolder) {
      router.push(buildMangaDetailRoute(file.path))
    } else {
      store.navigateTo(file.path)
    }
  } else {
    fileService.openPath(file.path)
  }
}

const handleClick = (file: any, event: MouseEvent) => {
  if (store.renamingPath === file.path) return
  store.toggleSelection(file.path, event.ctrlKey || event.metaKey)
}

const triggerRename = () => {
  if (store.selectedPaths.size === 1) {
    store.initRename(
      Array.from(store.selectedPaths)[0],
      fileService.separator()
    )
  }
}

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'F2') {
    triggerRename()
  }
}

onMounted(async () => {
  await store.init()
  store.selectedPaths.clear()
  store.renamingPath = ''
  tempPath.value = store.currentPath
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})

onActivated(async () => {
  await store.restoreFromDetail()
  store.selectedPaths.clear()
  tempPath.value = store.currentPath || ''
})

watch(
  () => store.currentPath,
  newVal => {
    tempPath.value = newVal || ''
  }
)
</script>

<style scoped>
.library-container {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background-color: #101014;
  color: #e0e0e0;
}

.fixed-top-area {
  flex-shrink: 0;
}

.toolbar-header {
  display: flex;
  align-items: center;
  height: 52px;
  padding: 0 16px;
  gap: 12px;
}

.nav-controls {
  display: flex;
  gap: 4px;
}

.address-bar-wrapper {
  flex: 1;
  overflow: hidden;
  border-radius: 4px;
}

.address-bar-wrapper.disabled {
  opacity: 0.5;
  pointer-events: none;
}

.address-bar {
  display: flex;
  align-items: center;
  height: 32px;
  padding: 0 12px;
  gap: 8px;
  border: 1px solid transparent;
  border-radius: 4px;
  background-color: #18181c;
  transition: background-color 0.2s;
}

.address-bar:focus-within {
  background-color: #252529;
}

.path-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  color: #ddd;
  outline: none;
  caret-color: #ddd;
  cursor: text;
}

.search-bar {
  width: 240px;
}

:deep(.custom-search.n-input) {
  --n-border: 1px solid transparent !important;
  --n-border-focus: 1px solid transparent !important;
  --n-border-hover: 1px solid transparent !important;
  --n-box-shadow-focus: none !important;
  background-color: #18181c !important;
}

:deep(.custom-search.n-input:hover),
:deep(.custom-search.n-input.n-input--focus),
:deep(.custom-search.n-input.n-input--stateful) {
  background-color: #252529 !important;
}

:deep(.custom-search .n-input__border),
:deep(.custom-search .n-input__state-border) {
  display: none !important;
  box-shadow: none !important;
}

:deep(.custom-search input) {
  caret-color: #ddd !important;
}

.action-bar {
  display: flex;
  align-items: center;
  height: 44px;
  padding: 0 16px;
  gap: 8px;
  border-bottom: 1px solid #1e1e24;
  background-color: #141417;
}

.divider {
  width: 1px;
  height: 18px;
  margin: 0 4px;
  background-color: #333;
}

.right-switches {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-left: auto;
  gap: 8px;
}

.action-group {
  display: flex;
  align-items: center;
}

.icon-switch-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toggle-action-btn {
  width: 34px !important;
  height: 34px !important;
  padding: 0 !important;
  border-radius: 6px;
}

.toggle-action-btn.active {
  color: #63e2b7 !important;
}

:deep(.toggle-action-btn.active.n-button--secondary-type) {
  --n-color: #252529 !important;
  --n-color-hover: #2c2c31 !important;
  --n-color-pressed: #2c2c31 !important;
  --n-text-color: #63e2b7 !important;
  --n-text-color-hover: #63e2b7 !important;
  --n-text-color-pressed: #63e2b7 !important;
  --n-border: 1px solid transparent !important;
  --n-border-hover: 1px solid transparent !important;
  --n-border-pressed: 1px solid transparent !important;
}

.file-content {
  flex: 1;
  min-height: 0;
  overflow-y: scroll;
  box-sizing: border-box;
  margin-top: 16px;
  margin-bottom: 16px;
  padding-left: 16px;
  padding-right: 16px;
  scrollbar-width: thin;
  scrollbar-color: #2a2a2f transparent;
  scrollbar-gutter: stable;
}

.file-content::-webkit-scrollbar {
  width: 6px;
}

.file-content::-webkit-scrollbar-track {
  background: transparent;
}

.file-content::-webkit-scrollbar-thumb {
  border-radius: 3px;
  background: #2a2a2f;
}

.file-content.empty {
  overflow: hidden;
  padding: 0;
  margin-top: 0;
  margin-bottom: 0;
}

.spin-wrap {
  height: 100%;
}

.spin-wrap :deep(.n-spin-container) {
  height: 100%;
}

.spin-wrap :deep(.n-spin-content) {
  height: 100%;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 10px;
  color: #444;
}

.ellipsis {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.grid-view {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: 12px;
  padding-top: 8px;
  padding-bottom: 8px;
}

.file-item-grid {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 4px;
  border: 1px solid transparent;
  border-radius: 6px;
  user-select: none;
  -webkit-user-select: none;
}

.file-item-grid:hover {
  background-color: #ffffff08;
}

.file-item-grid.selected {
  background: #263241;
}

.file-item-grid.selected:hover {
  background: #263241;
}

.file-item-grid.cut {
  opacity: 0.4;
  border-style: dashed;
}

.icon-wrapper {
  margin-bottom: 8px;
  user-select: none;
  -webkit-user-select: none;
}

.name-wrapper {
  width: 100%;
  padding: 0 4px;
  text-align: center;
  user-select: none;
  -webkit-user-select: none;
}

.file-name {
  display: block;
  font-size: 13px;
  color: #ccc;
  user-select: none;
  -webkit-user-select: none;
}

.selected .file-name {
  color: #fff;
}

.rename-input {
  width: 100%;
  padding: 2px;
  border: 1px solid #63e2b7;
  border-radius: 3px;
  background: #18181c;
  color: #fff;
  font-size: 13px;
  text-align: center;
  outline: none;
  user-select: text;
  -webkit-user-select: text;
}

.list-view {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding-top: 8px;
  padding-bottom: 8px;
}

.file-item-list {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: 6px;
  user-select: none;
  -webkit-user-select: none;
}

.file-item-list:hover {
  background-color: #ffffff08;
}

.file-item-list.selected {
  background: #263241;
}

.file-item-list.selected:hover {
  background: #263241;
}

.file-item-list.cut {
  opacity: 0.4;
}

.list-name {
  font-size: 14px;
  color: #ccc;
  user-select: none;
  -webkit-user-select: none;
}

.selected .list-name {
  color: #fff;
}

.rename-input-list {
  flex: 1;
  min-width: 0;
  padding: 2px 6px;
  border: 1px solid #63e2b7;
  border-radius: 3px;
  background: #18181c;
  color: #fff;
  font-size: 14px;
  outline: none;
  user-select: text;
  -webkit-user-select: text;
}
</style>