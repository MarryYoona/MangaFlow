<template>
  <div class="forum-page" @click="clearSelection">
    <section class="panel-region filter-panel" @click.stop>
      <div class="filter-row row-section">
        <div class="icon-box">
          <n-icon size="18"><AlbumsOutline /></n-icon>
        </div>
        <div class="filter-options">
          <button
            class="filter-chip ellipsis-1"
            :class="{ active: forumStore.activeSectionKey === 'all' }"
            @click="forumStore.selectSection('all')"
          >
            All
          </button>
          <button
            v-for="section in forumStore.visibleSections"
            :key="section.id"
            class="filter-chip ellipsis-1"
            :class="{ active: forumStore.activeSectionKey === section.key }"
            @click="forumStore.selectSection(section.key)"
          >
            {{ section.name }}
          </button>
        </div>
      </div>

      <div class="filter-row row-category">
        <div class="icon-box">
          <n-icon size="18"><GridOutline /></n-icon>
        </div>
        <div class="filter-options">
          <button
            class="filter-chip ellipsis-1"
            :class="{ active: forumStore.activeCategoryKey === 'all' }"
            @click="forumStore.selectCategory('all')"
          >
            All
          </button>
          <button
            v-for="category in forumStore.visibleCategories"
            :key="category.id"
            class="filter-chip ellipsis-1"
            :class="{ active: forumStore.activeCategoryKey === category.key }"
            @click="forumStore.selectCategory(category.key)"
          >
            {{ category.name }}
          </button>
        </div>
      </div>
    </section>

    <section class="panel-region action-panel" @click.stop>
      <div class="count-badge">
        {{ forumStore.resultCount }} THREAD{{ forumStore.resultCount !== 1 ? 'S' : '' }}
      </div>

      <div class="search-container">
        <n-input
          v-model:value="forumStore.searchQuery"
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

      <div class="actions-group">
        <n-button
          class="icon-btn-style btn-create"
          :focusable="false"
          :bordered="false"
          @click="openCreate"
        >
          <n-icon size="16"><AddOutline /></n-icon>
        </n-button>

        <n-button
          v-if="selectedThread && canDeleteSelectedThread"
          class="icon-btn-style btn-delete"
          :focusable="false"
          :bordered="false"
          :loading="deletingId === selectedThread.id"
          @click="handleDeleteSelected"
        >
          <n-icon size="16" v-if="deletingId !== selectedThread.id"><TrashOutline /></n-icon>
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
    </section>

    <section class="panel-region content-panel" @click.stop>
      <div
        ref="resultsBodyRef"
        class="results-body"
        :style="{ '--thread-row-height': `${rowHeight}px` }"
      >
        <div v-if="!accountStore.isLoggedIn" class="state-block">Please sign in to view the forum</div>
        <div v-else-if="forumStore.loading" class="state-block">Loading...</div>
        <div v-else-if="forumStore.error" class="state-block">Failed to load forum</div>
        <div v-else-if="forumStore.displayedThreads.length === 0" class="state-block">
          No matching results found
        </div>

        <div v-else class="thread-list">
          <article
            v-for="item in forumStore.displayedThreads"
            :key="item.id"
            class="thread-row"
            :class="{ 'is-selected': selectedThreadId === item.id }"
            @click.stop="selectThread(item.id)"
            @dblclick.stop="openThread(item.id)"
          >
            <div class="thread-main">
              <div class="thread-title-line">
                <button class="thread-title ellipsis-1" @click.stop="openThread(item.id)">
                  {{ item.title }}
                </button>

                <span class="thread-tag ellipsis-1" :class="getSectionTagClass(item.section?.key)">
                  <span class="pill-text">{{ item.section?.name || '-' }}</span>
                </span>

                <span
                  class="thread-tag ellipsis-1"
                  :class="getCategoryTagClass(item.category?.key)"
                >
                  <span class="pill-text">{{ item.category?.name || '-' }}</span>
                </span>
              </div>

              <div class="thread-meta-line">
                <span class="meta-item">OP {{ getUserLabel(item.author?.email) }}</span>
                <span class="meta-item">Floor {{ item.post_count }}</span>
                <span class="meta-item">Created {{ formatDateTime(item.created_at) }}</span>
                <span class="meta-item">Last Reply {{ formatDateTime(item.last_post_at) }}</span>
              </div>
            </div>

            <div class="thread-enter" @click.stop="openThread(item.id)">
              <n-icon size="18"><ChevronForwardOutline /></n-icon>
            </div>
          </article>
        </div>
      </div>
    </section>

    <ForumEditorModal
      v-model:show="editorVisible"
      :sections="forumStore.visibleSections"
      :categories="forumStore.categories"
      @saved="handleCreated"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  AlbumsOutline,
  GridOutline,
  SearchOutline,
  AddOutline,
  TrashOutline,
  ChevronForwardOutline
} from '@vicons/ionicons5'
import { useForumStore } from '../store/store'
import { useAccountStore } from '../../account/store/store'
import { useContentToast } from '../../../shared/feedback/contentToast'
import ForumEditorModal from '../components/ForumEditorModal.vue'
import { RouteName } from '../../../shared/routing'

const router = useRouter()
const forumStore = useForumStore()
const accountStore = useAccountStore()
const toast = useContentToast()

const selectedThreadId = ref<string | null>(null)
const editorVisible = ref(false)
const deletingId = ref('')

const resultsBodyRef = ref<HTMLElement | null>(null)
const rowHeight = ref(60)

let resizeObserver: ResizeObserver | null = null

const selectedThread = computed(() => {
  return forumStore.displayedThreads.find((item) => item.id === selectedThreadId.value) || null
})

const canDeleteSelectedThread = computed(() => {
  if (!selectedThread.value || !accountStore.user) return false
  return accountStore.isAdmin || selectedThread.value.author_id === accountStore.user.id
})

const recalcRowHeight = async () => {
  await nextTick()

  const el = resultsBodyRef.value
  if (!el) return

  const targetRows = 8
  const rowGap = 7
  const available = el.clientHeight

  const next = Math.floor((available - rowGap * (targetRows - 1)) / targetRows)
  rowHeight.value = Math.max(next, 44)
}

const clearSelection = () => {
  selectedThreadId.value = null
}

const selectThread = (id: string) => {
  selectedThreadId.value = selectedThreadId.value === id ? null : id
}

const openThread = (threadId: string) => {
  router.push({ name: RouteName.ForumThread, params: { threadId } })
}

const openCreate = () => {
  if (!accountStore.isLoggedIn) {
    toast.warning('请先登录后发帖')
    return
  }

  editorVisible.value = true
}

const handleCreated = (threadId: string) => {
  clearSelection()
  router.push({ name: RouteName.ForumThread, params: { threadId } })
}

const handleDeleteSelected = async () => {
  if (!selectedThread.value || deletingId.value || !canDeleteSelectedThread.value) return

  deletingId.value = selectedThread.value.id
  try {
    await forumStore.removeThread(selectedThread.value.id)
    toast.success('帖子已删除')
    clearSelection()
  } catch (error: any) {
    toast.error(error?.message || '删除帖子失败')
  } finally {
    deletingId.value = ''
  }
}

const getUserLabel = (email?: string | null) => {
  if (!email) return 'Unknown'
  return email.split('@')[0]
}

const formatDateTime = (value: string) => {
  if (!value) return '-'
  return new Date(value).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getSectionTagClass = (key?: string | null) => {
  if (key === 'camelot') return 'tag-camelot'
  if (key === 'avalon') return 'tag-avalon'
  return 'tag-default'
}

const getCategoryTagClass = (key?: string | null) => {
  if (key === 'round-table') return 'tag-sub'
  if (key === 'treasury') return 'tag-sub'
  if (key === 'mists') return 'tag-sub'
  if (key === 'holy-grail') return 'tag-sub'
  return 'tag-default'
}

onMounted(async () => {
  if (accountStore.isLoggedIn) {
    await forumStore.load()
  }

  await recalcRowHeight()

  if (resultsBodyRef.value) {
    resizeObserver = new ResizeObserver(() => {
      void recalcRowHeight()
    })
    resizeObserver.observe(resultsBodyRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})

watch(
  () => accountStore.isLoggedIn,
  async (loggedIn) => {
    if (loggedIn) {
      await forumStore.load()
    } else {
      clearSelection()
    }
    await recalcRowHeight()
  }
)

watch(
  () => forumStore.displayedThreads.length,
  () => {
    void recalcRowHeight()
  }
)
</script>

<style scoped>
.forum-page {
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

.row-section .icon-box {
  background-color: rgba(99, 226, 183, 0.08);
  color: #63e2b7;
}

.row-category .icon-box {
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

.thread-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.thread-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 36px;
  gap: 12px;
  align-items: center;
  height: var(--thread-row-height, 60px);
  box-sizing: border-box;
  padding: 8px 13px;
  background: #1a1a20;
  border-radius: 10px;
  cursor: pointer;
  transition: background-color 0.16s ease;
}

.thread-row:hover {
  background: #21222a;
}

.thread-row.is-selected {
  background: #263241;
}

.thread-main {
  min-width: 0;
}

.thread-title-line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.thread-title {
  border: none;
  background: transparent;
  color: #f4f4f6;
  font-size: 14px;
  font-weight: 600;
  padding: 0;
  cursor: pointer;
  min-width: 0;
  text-align: left;
  max-width: 100%;
}

.thread-tag {
  flex-shrink: 0;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1;
  max-width: 140px;
  border: none;
  box-shadow: none;
}

.pill-text {
  display: block;
  line-height: 1;
  transform: translateY(-0.5px);
}

.tag-default {
  background: #2a2d36;
  color: #d8dbe2;
}

.tag-camelot {
  background: rgba(99, 226, 183, 0.12);
  color: #78e8c1;
}

.tag-avalon {
  background: rgba(97, 175, 239, 0.12);
  color: #86c2fb;
}

.tag-sub {
  background: #262930;
  color: #c7cad2;
}

.thread-meta-line {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}

.meta-item {
  font-size: 11px;
  color: #8a8d97;
}

.thread-enter {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  color: #8f94a0;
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

:deep(.n-button__content) {
  width: 100%;
  height: 100%;
  display: flex !important;
  align-items: center;
  justify-content: center;
  padding: 0 !important;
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

:deep(.btn-delete.n-button) {
  background-color: rgba(224, 108, 117, 0.08) !important;
  color: #e06c75 !important;
}

:deep(.btn-create.n-button:hover) {
  background-color: rgba(99, 226, 183, 0.15) !important;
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
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>