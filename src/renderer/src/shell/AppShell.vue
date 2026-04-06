<template>
  <div class="app-container">
    <div class="window-drag-region">
      <div class="app-title">MANGA FLOW</div>
      <div class="window-controls">
        <div class="control-btn" @click="minimize">
          <n-icon size="16"><RemoveOutline /></n-icon>
        </div>

        <div class="control-btn disabled" title="窗口大小已固定">
          <n-icon size="14"><StopOutline /></n-icon>
        </div>

        <div class="control-btn close" @click="close">
          <n-icon size="18"><CloseOutline /></n-icon>
        </div>
      </div>
    </div>

    <n-layout has-sider class="app-body-layout">
      <div class="sider-shell" @mouseenter="isSiderHover = true" @mouseleave="isSiderHover = false">
        <n-layout-sider
          bordered
          collapse-mode="width"
          :collapsed-width="64"
          :width="240"
          :collapsed="collapsed"
          content-style="height: 100%;"
          style="background-color: #18181c; height: 100%;"
        >
          <div class="logo-area">
            <n-icon size="28" color="#63e2b7"><BookOutline /></n-icon>
            <span v-if="!collapsed" class="logo-text ellipsis">MMGA</span>
          </div>

          <n-menu
            v-model:value="activeKey"
            :collapsed="collapsed"
            :collapsed-width="64"
            :collapsed-icon-size="22"
            :options="menuOptions"
            @update:value="handleMenuUpdate"
          />
        </n-layout-sider>

        <div class="sider-toggle-btn" :class="{ show: isSiderHover }" @click="collapsed = !collapsed">
          <n-icon size="14">
            <ChevronBackOutline v-if="!collapsed" />
            <ChevronForwardOutline v-else />
          </n-icon>
        </div>
      </div>

      <n-layout-content class="main-content" content-style="height: 100%; overflow: hidden;">
        <div class="content-frame">
          <router-view v-slot="{ Component }">
            <transition name="fade" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>

          <ContentToastHost />
        </div>
      </n-layout-content>
    </n-layout>
  </div>
</template>

<script setup lang="ts">
import { h, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { NIcon } from 'naive-ui'
import {
  SearchOutline,
  FolderOpenOutline,
  SettingsOutline,
  RemoveOutline,
  StopOutline,
  CloseOutline,
  BookOutline,
  ChevronBackOutline,
  ChevronForwardOutline,
  FingerPrintOutline,
  ReaderOutline,
  ChatbubblesOutline
} from '@vicons/ionicons5'
import { RouteName, type RouteName as RouteNameType } from '../shared/routing'
import ContentToastHost from '../shared/feedback/ContentToastHost.vue'

const router = useRouter()
const route = useRoute()

const collapsed = ref(false)
const activeKey = ref<RouteNameType | null>(null)
const isSiderHover = ref(false)

function renderIcon(icon: any) {
  return () => h(NIcon, null, { default: () => h(icon) })
}

const menuOptions = [
  { label: '账号', key: RouteName.Account, icon: renderIcon(FingerPrintOutline) },
  { label: '资讯', key: RouteName.News, icon: renderIcon(ReaderOutline) },
  { label: '论坛', key: RouteName.Forum, icon: renderIcon(ChatbubblesOutline) },
  { label: '资源检索', key: RouteName.Search, icon: renderIcon(SearchOutline) },
  { label: '本地库', key: RouteName.Library, icon: renderIcon(FolderOpenOutline) },
  { label: '设置', key: RouteName.Settings, icon: renderIcon(SettingsOutline) }
]

const routeToMenuKeyMap: Partial<Record<RouteNameType, RouteNameType>> = {
  [RouteName.ForumThread]: RouteName.Forum,
  [RouteName.MangaDetail]: RouteName.Library,
  [RouteName.Reader]: RouteName.Library
}

watch(
  () => route.name as RouteNameType | undefined,
  (newVal) => {
    activeKey.value = newVal ? (routeToMenuKeyMap[newVal] ?? newVal) : null
  },
  { immediate: true }
)

const handleMenuUpdate = (key: RouteNameType) => {
  router.push({ name: key })
}

const minimize = () => window.windowAPI.minimize()
const close = () => window.windowAPI.close()
</script>

<style scoped>
.app-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #101014;
  overflow: hidden;
  font-family: 'Segoe UI', system-ui;
}

.window-drag-region {
  flex-shrink: 0;
  height: 32px;
  background-color: #18181c;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-left: 16px;
  -webkit-app-region: drag;
  border-bottom: 1px solid #1e1e24;
}

.app-title {
  color: #aaa;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1px;
}

.window-controls {
  display: flex;
  -webkit-app-region: no-drag;
}

.control-btn {
  width: 46px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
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

.app-body-layout {
  flex: 1;
  min-height: 0;
  background-color: #101014;
}

.sider-shell {
  position: relative;
  height: 100%;
  overflow: visible;
  z-index: 20;
}

.main-content {
  min-width: 0;
  background-color: #101014;
}

.content-frame {
  position: relative;
  height: 100%;
  width: 100%;
  overflow: hidden;
}

.logo-area {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 4px;
}

.logo-text {
  font-weight: bold;
  color: #fff;
  font-size: 15px;
}

.sider-toggle-btn {
  position: absolute;
  top: 50%;
  right: -16px;
  transform: translateY(-50%);
  width: 16px;
  height: 48px;
  background-color: #1f1f23;
  border: 1px solid #2d2d30;
  border-left: none;
  border-radius: 0 6px 6px 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #888;
  cursor: pointer;
  z-index: 30;
  opacity: 0;
  transition:
    opacity 0.2s,
    background-color 0.2s,
    color 0.2s;
}

.sider-toggle-btn.show {
  opacity: 1;
}

.sider-toggle-btn:hover {
  background-color: #333;
  color: #fff;
}

.ellipsis {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>