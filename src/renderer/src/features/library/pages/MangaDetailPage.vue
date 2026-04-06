<template>
  <div class="manga-detail-container">
    <div class="header">
      <n-button
        quaternary
        circle
        :focusable="false"
        class="back-btn"
        @click="router.back()"
      >
        <template #icon>
          <n-icon size="20">
            <ArrowBackOutline />
          </n-icon>
        </template>
      </n-button>

      <span class="title ellipsis">
        {{ mangaInfo?.name || '加载中...' }}
      </span>

      <n-button
        quaternary
        circle
        :focusable="false"
        class="open-folder-btn"
        @click="openFolder"
      >
        <template #icon>
          <n-icon size="18">
            <FolderOpenOutline />
          </n-icon>
        </template>
      </n-button>
    </div>

    <div class="body-content">
      <div v-if="mangaInfo" class="detail-body">
        <section class="left-panel">
          <div class="cover-card">
            <img
              v-if="mangaInfo.cover"
              :src="toSafeFileSrc(mangaInfo.cover)"
              class="cover-img"
            />
            <div v-else class="no-cover">
              <n-icon size="36" color="#555">
                <ImageOutline />
              </n-icon>
            </div>
          </div>

          <div class="meta-card">
            <h2 class="manga-title clamp-2">{{ mangaInfo.name }}</h2>
            <div class="tag chapter-count-badge ellipsis">
              <span class="pill-text">共 {{ mangaInfo.totalChapters }} 章</span>
            </div>
          </div>
        </section>

        <section class="right-panel">
          <div class="section-header">
            <h3 class="section-title ellipsis">章节列表</h3>
          </div>

          <div class="chapters-scroll">
            <div class="chapters-grid">
              <div
                v-for="(chap, idx) in mangaInfo.chapters"
                :key="chap.path"
                class="chapter-item ellipsis"
                @click="openChapter(chap, idx)"
              >
                {{ chap.name }}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowBackOutline,
  FolderOpenOutline,
  ImageOutline
} from '@vicons/ionicons5'
import { parseMangaDetailRoute, buildReaderRoute } from '../../../shared/routing'
import { toSafeFileSrc } from '../../../shared/utils/fileSrc'
import type { MangaInfo, MangaChapter } from '../models'
import { libraryService } from '../services/service'

const route = useRoute()
const router = useRouter()
const { path } = parseMangaDetailRoute(route)
const mangaInfo = ref<MangaInfo | null>(null)

onMounted(async () => {
  if (path) {
    mangaInfo.value = await libraryService.getMangaInfo(path)
  }
})

const openFolder = () => {
  if (path) {
    libraryService.openPath(path)
  }
}

const openChapter = (chap: MangaChapter, idx: number) => {
  if (!mangaInfo.value) return

  router.push(
    buildReaderRoute({
      mangaPath: path,
      chapterPath: chap.path,
      mangaName: mangaInfo.value.name,
      chapterName: chap.name,
      chapterIndex: idx + 1,
      totalChapters:
        mangaInfo.value.totalChapters || mangaInfo.value.chapters?.length || 0
    })
  )
}
</script>

<style scoped>
.manga-detail-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #101014;
  color: #fff;
  overflow: hidden;
}

.header {
  flex-shrink: 0;
  height: 48px;
  display: flex;
  align-items: center;
  padding: 0 14px;
  gap: 10px;
  border-bottom: 1px solid #1e1e24;
  background: #101014;
}

.title {
  flex: 1;
  min-width: 0;
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  color: #e8e8e8;
}

.body-content {
  flex: 1;
  min-height: 0;
}

.detail-body {
  height: 100%;
  display: grid;
  grid-template-columns: 4fr 6fr;
  gap: 14px;
  padding: 14px;
  box-sizing: border-box;
}

.left-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  min-width: 0;
}

.cover-card {
  flex: 1;
  min-height: 0;
  background-color: #141417;
  border: 1px solid #1e1e24;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 6px;
  background-color: #0f0f12;
}

.no-cover {
  width: 100%;
  height: 100%;
  border-radius: 6px;
  background-color: #0f0f12;
  display: flex;
  align-items: center;
  justify-content: center;
}

.meta-card {
  background-color: #141417;
  border: 1px solid #1e1e24;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  min-width: 0;
}

.manga-title {
  margin: 0;
  width: 100%;
  font-size: 18px;
  line-height: 1.35;
  color: #fff;
  word-break: break-word;
}

.clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.tag {
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
}

.chapter-count-badge {
  height: 20px;
  padding: 0 8px;
  border: none;
  border-radius: 999px;
  background: rgba(99, 226, 183, 0.12);
  box-shadow: none;
  color: #78e8c1;
}

.pill-text {
  display: block;
  line-height: 1;
}

.right-panel {
  background-color: #141417;
  border: 1px solid #1e1e24;
  border-radius: 8px;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.section-header {
  flex-shrink: 0;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 14px;
  border-bottom: 1px solid #1e1e24;
}

.section-title {
  margin: 0;
  max-width: 100%;
  font-size: 14px;
  font-weight: 700;
  color: #dcdcdc;
  text-align: center;
}

.chapters-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: scroll;
  padding: 12px;
  box-sizing: border-box;
  scrollbar-width: thin;
  scrollbar-color: #2a2a2f transparent;
}

.chapters-scroll::-webkit-scrollbar {
  width: 6px;
}

.chapters-scroll::-webkit-scrollbar-track {
  margin: 0;
  background: transparent;
}

.chapters-scroll::-webkit-scrollbar-thumb {
  background: #2a2a2f;
  border-radius: 3px;
}

.chapters-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 10px;
}

.chapter-item {
  padding: 10px 12px;
  border: none;
  border-radius: 8px;
  background: #1b1d24;
  text-align: center;
  color: #d7d9df;
  font-size: 13px;
  cursor: pointer;
  transition:
    background-color 0.2s,
    color 0.2s;
}

.chapter-item:hover {
  background-color: #232730;
  color: #fff;
}

.ellipsis {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>