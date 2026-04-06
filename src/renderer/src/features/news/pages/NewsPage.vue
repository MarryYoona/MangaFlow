<template>
  <div class="news-page" @click="clearSelection">
    <section class="panel-region filter-panel" @click.stop>
      <div class="filter-row row-status">
        <div class="icon-box">
          <n-icon size="18"><AlbumsOutline /></n-icon>
        </div>
        <div class="filter-options">
          <button
            class="filter-chip"
            :class="{ active: newsStore.activeStatus === 'all' }"
            @click="newsStore.selectStatus('all')"
          >
            All
          </button>
          <button
            class="filter-chip"
            :class="{ active: newsStore.activeStatus === 'ongoing' }"
            @click="newsStore.selectStatus('ongoing')"
          >
            Ongoing
          </button>
          <button
            class="filter-chip"
            :class="{ active: newsStore.activeStatus === 'completed' }"
            @click="newsStore.selectStatus('completed')"
          >
            Completed
          </button>
        </div>
      </div>

      <div class="filter-row row-source">
        <div class="icon-box">
          <n-icon size="18"><CompassOutline /></n-icon>
        </div>
        <div class="filter-options">
          <button
            class="filter-chip ellipsis-1"
            :class="{ active: newsStore.activeSourceKey === 'all' }"
            @click="newsStore.selectSource('all')"
          >
            All
          </button>
          <button
            v-for="source in newsStore.visibleSources"
            :key="source.key"
            class="filter-chip ellipsis-1"
            :class="{ active: newsStore.activeSourceKey === source.key }"
            @click="newsStore.selectSource(source.key)"
          >
            {{ source.name }}
          </button>
        </div>
      </div>

      <div class="filter-row filter-row-fixed row-filter">
        <div class="icon-box">
          <n-icon size="18">
            <CalendarOutline
              v-if="newsStore.activeStatus === 'ongoing' || newsStore.activeStatus === 'completed'"
            />
            <FilterOutline v-else />
          </n-icon>
        </div>

        <div v-if="newsStore.activeStatus === 'ongoing'" class="filter-options">
          <button
            class="filter-chip ellipsis-1"
            :class="{ active: newsStore.activeWeekday === 'all' }"
            @click="newsStore.selectWeekday('all')"
          >
            All
          </button>
          <button
            v-for="weekday in newsStore.weekdayOptions"
            :key="weekday.key"
            class="filter-chip ellipsis-1"
            :class="{ active: newsStore.activeWeekday === weekday.key }"
            @click="newsStore.selectWeekday(weekday.key)"
          >
            {{ weekday.label === '全部' ? 'All' : weekday.label }}
          </button>
        </div>

        <div
          v-else-if="newsStore.activeStatus === 'completed'"
          class="filter-options year-filter-options"
        >
          <button
            v-for="option in newsStore.yearFilterOptions"
            :key="String(option.key)"
            class="filter-chip ellipsis-1"
            :class="{ active: newsStore.activeYear === option.key }"
            @click="newsStore.selectYear(option.key)"
          >
            {{ option.label === '全部' ? 'All' : option.label }}
          </button>
          <div
            v-if="newsStore.yearFilterOptions.length === 1"
            class="filter-empty ellipsis-1"
          >
            No years available
          </div>
        </div>

        <div v-else class="filter-options"></div>
      </div>
    </section>

    <section class="panel-region action-panel" @click.stop>
      <div class="count-badge">
        {{ newsStore.resultCount }} ITEM{{ newsStore.resultCount !== 1 ? 'S' : '' }}
      </div>

      <div class="search-container">
        <n-input
          v-model:value="newsStore.searchQuery"
          placeholder="Quick search..."
          clearable
          size="small"
          class="compact-search-input"
          :bordered="false"
        >
          <template #prefix>
            <n-icon :component="SearchOutline" />
          </template>
        </n-input>
      </div>

      <div class="actions-group" v-if="accountStore.isAdmin">
        <n-button
          class="icon-btn-style btn-create"
          :focusable="false"
          :bordered="false"
          @click="openCreate"
        >
          <n-icon size="16"><AddOutline /></n-icon>
        </n-button>

        <n-button
          class="icon-btn-style btn-edit"
          :class="{ 'inactive-btn': !selectedEntry }"
          :focusable="false"
          :bordered="false"
          @click="selectedEntry && openEdit(selectedEntry)"
        >
          <n-icon size="16"><CreateOutline /></n-icon>
        </n-button>

        <n-button
          v-if="selectedEntry"
          class="icon-btn-style btn-delete"
          :focusable="false"
          :bordered="false"
          :loading="deletingId === selectedEntry.id"
          @click="handleDelete(selectedEntry.id)"
        >
          <n-icon size="16" v-if="deletingId !== selectedEntry.id"><TrashOutline /></n-icon>
        </n-button>
        <n-button
          v-else
          class="icon-btn-style btn-delete inactive-btn"
          :focusable="false"
          :bordered="false"
        >
          <n-icon size="16"><TrashOutline /></n-icon>
        </n-button>
      </div>

      <div class="last-updated-box" v-else>
        <span class="update-label">UPDATED</span>
        <span class="update-time">{{ lastUpdateText }}</span>
      </div>
    </section>

    <section class="panel-region content-panel" @click.stop="clearSelection">
      <div class="results-body">
        <div v-if="newsStore.loading" class="state-block">Loading...</div>
        <div v-else-if="newsStore.error" class="state-block">
          {{ newsStore.error }}
        </div>
        <div v-else-if="newsStore.displayedEntries.length === 0" class="state-block">
          No matching results found
        </div>

        <div v-else class="card-grid">
          <article
            v-for="item in newsStore.displayedEntries"
            :key="item.id"
            class="news-card"
            :class="{ 'is-selected': selectedEntryId === item.id }"
            @click.stop="selectCard(item.id)"
          >
            <a
              class="cover-link"
              :href="item.official_url"
              target="_blank"
              rel="noreferrer"
              @click.stop
            >
              <div class="cover-frame">
                <img
                  v-if="item.cover_path"
                  class="cover-image"
                  :src="getCoverUrl(item.cover_path)"
                  :alt="item.title"
                />
                <div v-else class="cover-placeholder">
                  <div class="placeholder-kicker ellipsis-1">
                    {{ item.source?.name || 'SOURCE' }}
                  </div>
                  <div class="placeholder-title clamp-2">
                    {{ item.title }}
                  </div>
                </div>

                <div
                  class="status-badge ellipsis-1"
                  :class="item.status === 'ongoing' ? 'badge-ongoing' : 'badge-completed'"
                >
                  {{
                    item.status === 'ongoing'
                      ? getWeekdayLabel(item.weekday)
                      : (item.start_year ?? '--')
                  }}
                </div>

                <div v-if="!item.is_published" class="draft-badge ellipsis-1">
                  Draft
                </div>
              </div>
            </a>

            <div class="card-body">
              <a
                class="card-title ellipsis-1"
                :href="item.official_url"
                target="_blank"
                rel="noreferrer"
                @click.stop
              >
                {{ item.title }}
              </a>

              <div class="card-meta-stack">
                <div class="meta-line">
                  <span class="meta-label">Author</span>
                  <span class="meta-value ellipsis-1">
                    {{ item.author || 'Unknown' }}
                  </span>
                </div>
                <div class="meta-line">
                  <span class="meta-label">Source</span>
                  <span class="meta-value ellipsis-1">
                    {{ item.source?.name || '-' }}
                  </span>
                </div>
              </div>

              <p class="card-summary clamp-3">
                {{ item.summary || 'No description available.' }}
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <NewsEditorModal
      v-model:show="editorVisible"
      :mode="editorMode"
      :entry="editingEntry"
      :sources="newsStore.visibleSources"
      @saved="handleSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import {
  AlbumsOutline,
  CompassOutline,
  CalendarOutline,
  FilterOutline,
  CreateOutline,
  TrashOutline,
  AddOutline,
  SearchOutline
} from '@vicons/ionicons5'
import { useAccountStore } from '../../account/store/store'
import { useContentToast } from '../../../shared/feedback/contentToast'
import type { NewsEntry, NewsWeekday } from '../models'
import NewsEditorModal from '../components/NewsEditorModal.vue'
import { newsService } from '../services/service'
import { useNewsStore } from '../store/store'

const newsStore = useNewsStore()
const accountStore = useAccountStore()
const toast = useContentToast()

const selectedEntryId = ref<string | null>(null)
const selectedEntry = computed(() => {
  return newsStore.displayedEntries.find((e) => e.id === selectedEntryId.value) || null
})

const editorVisible = ref(false)
const editorMode = ref<'create' | 'edit'>('create')
const editingEntry = ref<NewsEntry | null>(null)
const deletingId = ref('')

const clearSelection = () => {
  selectedEntryId.value = null
}

const selectCard = (id: string) => {
  selectedEntryId.value = selectedEntryId.value === id ? null : id
}

const lastUpdateText = computed(() => {
  const date = new Date()
  return date.toLocaleDateString('en-GB').replace(/\//g, '.')
})

const weekdayLabelMap: Record<NewsWeekday, string> = {
  monday: '月曜日',
  tuesday: '火曜日',
  wednesday: '水曜日',
  thursday: '木曜日',
  friday: '金曜日',
  saturday: '土曜日',
  sunday: '日曜日',
  other: 'その他'
}

const getWeekdayLabel = (weekday: NewsWeekday | null) => {
  if (!weekday) return 'Unknown'
  return weekdayLabelMap[weekday]
}

const getCoverUrl = (path: string | null) => {
  return newsService.getCoverUrl(path)
}

const openCreate = () => {
  editorMode.value = 'create'
  editingEntry.value = null
  editorVisible.value = true
}

const openEdit = (entry: NewsEntry) => {
  editorMode.value = 'edit'
  editingEntry.value = entry
  editorVisible.value = true
}

const handleSaved = () => {
  editingEntry.value = null
  clearSelection()
}

const handleDelete = async (id: string) => {
  if (deletingId.value) return
  deletingId.value = id
  try {
    await newsStore.removeEntry(id)
    toast.success('Deleted successfully')
    clearSelection()
  } catch (error: any) {
    toast.error(error?.message || 'Delete failed')
  } finally {
    deletingId.value = ''
  }
}

onMounted(() => {
  void newsStore.load()
})
</script>

<style scoped>
.news-page {
  position: relative;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 16px 24px;
  background-color: #070709;
  color: #e0e0e0;
  box-sizing: border-box;
  font-family: 'Inter', '-apple-system', 'Segoe UI', 'PingFang SC', sans-serif;
  -webkit-font-smoothing: antialiased;
}

.panel-region {
  background-color: #121216;
  border: 1px solid #1e1e24;
  border-radius: 10px;
}

.filter-panel {
  flex-shrink: 0;
  padding: 12px 20px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 14px;
}

.filter-row + .filter-row {
  margin-top: 10px;
}

.icon-box {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.row-status .icon-box {
  background-color: rgba(99, 226, 183, 0.08);
  color: #63e2b7;
}

.row-source .icon-box {
  background-color: rgba(198, 120, 221, 0.08);
  color: #c678dd;
}

.row-filter .icon-box {
  background-color: rgba(97, 175, 239, 0.08);
  color: #61afef;
}

.filter-options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 28px;
}

.year-filter-options {
  flex-wrap: nowrap;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.year-filter-options::-webkit-scrollbar {
  display: none;
}

.filter-chip {
  height: 26px;
  border: none;
  background: transparent;
  color: #70737c;
  padding: 0 10px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.2s ease;
  outline: none;
}

.filter-chip:hover {
  color: #c7c9d1;
}

.filter-chip.active {
  color: #f4f4f6;
  background-color: #23232a;
}

.filter-empty {
  height: 26px;
  display: flex;
  align-items: center;
  color: #4a4a52;
  font-size: 12px;
}

.action-panel {
  flex-shrink: 0;
  height: 48px;
  padding: 0 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.count-badge {
  font-family: 'SFMono-Regular', Consolas, Menlo, monospace;
  font-size: 11px;
  font-weight: 600;
  color: #71717a;
  min-width: 80px;
}

.search-container {
  flex: 1;
  max-width: 360px;
  display: flex;
  justify-content: center;
}

:deep(.compact-search-input.n-input) {
  --n-border: none !important;
  --n-border-hover: none !important;
  --n-border-focus: none !important;
  --n-box-shadow-focus: none !important;
  --n-color: #1a1a20 !important;
  --n-color-focus: #1d1d26 !important;
  --n-text-color: #e0e0e0 !important;
  --n-placeholder-color: #52525b !important;
  --n-icon-color-focus: #e0e0e0 !important;
  --n-icon-color: #52525b !important;
  border-radius: 6px;
  background-color: #1a1a20 !important;
  font-size: 13px;
  transition: all 0.2s ease;
  box-shadow: none !important;
  outline: none !important;
}

:deep(.compact-search-input.n-input:hover) {
  background-color: #202028 !important;
}

.actions-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 100px;
  justify-content: flex-end;
}

.last-updated-box {
  min-width: 100px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
}

.update-label {
  font-size: 9px;
  color: #4a4a52;
  letter-spacing: 0.1em;
  font-family: 'SFMono-Regular', Consolas, monospace;
}

.update-time {
  font-size: 12px;
  color: #888891;
  font-weight: 500;
  margin-top: 1px;
}

.content-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px 4px 16px 16px;
}

.results-body {
  flex: 1;
  min-height: 0;
  overflow-y: scroll;
  overflow-x: hidden;
  padding-right: 12px;
  scrollbar-width: thin;
  scrollbar-color: #2a2a32 transparent;
  display: flex;
  flex-direction: column;
}

.results-body::-webkit-scrollbar {
  width: 4px;
}

.results-body::-webkit-scrollbar-thumb {
  background: #2a2a32;
  border-radius: 2px;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
  align-content: start;
}

.news-card {
  display: flex;
  flex-direction: column;
  background-color: #232329;
  border: none !important;
  border-radius: 10px;
  padding: 8px;
  overflow: hidden;
  cursor: pointer;
  outline: none;
  transition: background-color 0.15s ease;
  min-width: 0;
}

.news-card:hover {
  background-color: #2c2d36;
}

.news-card.is-selected {
  background-color: #2e3c4e;
}

.cover-frame {
  position: relative;
  aspect-ratio: 16 / 9;
  background: #0f0f11;
  border-radius: 6px;
  overflow: hidden;
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background-color: #121214;
  background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px);
  background-size: 12px 12px;
  overflow: hidden;
}

.placeholder-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  color: #e4e4e7;
  word-break: break-all;
}

.card-body {
  padding: 12px 4px 4px 4px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.card-title {
  display: block;
  color: #e4e4e7;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  word-break: break-all;
}

.meta-line {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  height: 18px;
  overflow: hidden;
}

.meta-value {
  color: #a1a1aa;
  flex: 1;
  word-break: break-all;
}

.card-summary {
  margin: 10px 0 0;
  color: #71717a;
  font-size: 12px;
  line-height: 1.5;
  min-height: calc(1.5em * 3);
  word-break: break-all;
}

.cover-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.cover-link {
  display: block;
  text-decoration: none;
  border-bottom: none;
  outline: none;
}

.placeholder-kicker {
  font-size: 11px;
  letter-spacing: 0.08em;
  color: #71717a;
  text-transform: uppercase;
  margin-bottom: 4px;
}

.status-badge,
.draft-badge {
  position: absolute;
  width: 64px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.badge-ongoing {
  top: 8px;
  right: 8px;
  background-color: rgba(99, 226, 183, 0.15);
  color: #63e2b7;
}

.badge-completed {
  top: 8px;
  right: 8px;
  background-color: rgba(161, 161, 170, 0.15);
  color: #a1a1aa;
}

.draft-badge {
  left: 8px;
  bottom: 8px;
  background-color: rgba(229, 192, 123, 0.15);
  color: #e5c07b;
}

.card-meta-stack {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.meta-label {
  color: #666670;
  flex-shrink: 0;
  width: 44px;
}

:deep(.n-button),
:deep(.n-button:focus),
:deep(.n-button:hover),
:deep(.n-button:active),
:deep(.n-button:disabled) {
  --n-ripple-color: transparent !important;
  --n-border: none !important;
  --n-border-hover: none !important;
  --n-border-focus: none !important;
  --n-border-active: none !important;
  --n-border-disabled: none !important;
  --n-box-shadow: none !important;
  --n-box-shadow-hover: none !important;
  --n-box-shadow-focus: none !important;
  --n-box-shadow-active: none !important;
  --n-box-shadow-disabled: none !important;
  --n-state-border-width: 0 !important;
  outline: none !important;
  box-shadow: none !important;
  border: none !important;
}

:deep(.n-button__border),
:deep(.n-button__state-border) {
  display: none !important;
}

:deep(.n-base-wave) {
  display: none !important;
}

.icon-btn-style {
  width: 28px !important;
  height: 28px !important;
  padding: 0 !important;
  border-radius: 6px !important;
  display: flex !important;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s ease;
  cursor: pointer;
}

.inactive-btn {
  cursor: default !important;
  opacity: 0.4;
  pointer-events: none !important;
}

:deep(.btn-create.n-button) {
  background-color: rgba(99, 226, 183, 0.08) !important;
  color: #63e2b7 !important;
}

:deep(.btn-edit.n-button) {
  background-color: rgba(97, 175, 239, 0.08) !important;
  color: #61afef !important;
}

:deep(.btn-delete.n-button) {
  background-color: rgba(224, 108, 117, 0.08) !important;
  color: #e06c75 !important;
}

:deep(.btn-create.n-button:hover) {
  background-color: rgba(99, 226, 183, 0.15) !important;
}

:deep(.btn-edit.n-button:not(.inactive-btn):hover) {
  background-color: rgba(97, 175, 239, 0.15) !important;
}

:deep(.btn-delete.n-button:not(.inactive-btn):hover) {
  background-color: rgba(224, 108, 117, 0.15) !important;
}

.state-block {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #52525b;
  font-size: 13px;
}

.ellipsis-1 {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.clamp-2 {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
  -webkit-line-clamp: 2;
}

.clamp-3 {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
  -webkit-line-clamp: 3;
}
</style>