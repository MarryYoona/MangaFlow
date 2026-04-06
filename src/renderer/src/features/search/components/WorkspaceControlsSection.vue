<template>
  <section class="setting-group">
    <div class="group-header">
      <div class="title-wrapper w-full" :class="workspaceId ? 'has-session' : 'no-session'">
        <div class="title-left">
          <div class="icon-box icon-browser">
            <n-icon size="20"><GridOutline /></n-icon>
          </div>
          <h3 class="group-title">工作空间</h3>
        </div>

        <template v-if="workspaceId">
          <span class="tag session-tag">
            <n-icon size="14"><BriefcaseOutline /></n-icon>
            <span class="tag-text">{{ workspaceId }}</span>
          </span>

          <span class="tag engine-tag">
            <n-icon size="14"><HardwareChipOutline /></n-icon>
            <span class="tag-text">{{ engineId }}</span>
          </span>
        </template>

        <div class="title-actions">
          <n-button
            secondary
            class="action-icon-btn"
            :focusable="false"
            :loading="loadingInitialize"
            @click="$emit('initialize-workspace')"
          >
            <template #icon><n-icon><PlayOutline /></n-icon></template>
          </n-button>

          <n-button
            secondary
            class="action-icon-btn"
            :focusable="false"
            :disabled="!workspaceId"
            @click="$emit('attach-active-webview')"
          >
            <template #icon><n-icon><InfiniteOutline /></n-icon></template>
          </n-button>

          <n-button
            secondary
            class="action-icon-btn"
            :focusable="false"
            :disabled="!workspaceId"
            @click="$emit('release-workspace')"
          >
            <template #icon><n-icon><PowerOutline /></n-icon></template>
          </n-button>
        </div>
      </div>
    </div>

    <div class="group-content">
      <div class="input-row">
        <n-input
          :value="siteUrl"
          class="custom-input flex-fill"
          placeholder="请输入"
          @update:value="$emit('update:site-url', $event)"
          @keyup.enter="$emit('go')"
        />
        <n-button secondary class="action-icon-btn" :focusable="false" @click="$emit('go')">
          <template #icon><n-icon><ArrowForwardOutline /></n-icon></template>
        </n-button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  GridOutline,
  BriefcaseOutline,
  HardwareChipOutline,
  PlayOutline,
  InfiniteOutline,
  PowerOutline,
  ArrowForwardOutline
} from '@vicons/ionicons5'

defineProps<{
  workspaceId: string
  engineId: string
  siteUrl: string
  loadingInitialize: boolean
}>()

defineEmits<{
  (e: 'update:site-url', value: string): void
  (e: 'go'): void
  (e: 'initialize-workspace'): void
  (e: 'attach-active-webview'): void
  (e: 'release-workspace'): void
}>()
</script>

<style scoped>
.icon-browser {
  background-color: #63e2b720;
  color: #63e2b7;
}
</style>