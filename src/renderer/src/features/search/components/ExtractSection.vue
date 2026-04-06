<template>
  <section class="setting-group">
    <div class="group-header">
      <div class="title-wrapper simple-title w-full">
        <div class="title-left">
          <div class="icon-box icon-download">
            <n-icon size="18"><LayersOutline /></n-icon>
          </div>
          <h3 class="group-title">数据提取</h3>
        </div>
      </div>
    </div>

    <div class="group-content">
      <div class="input-row">
        <n-input
          :value="saveName"
          class="custom-input flex-fill"
          placeholder="请输入"
          @update:value="$emit('update:save-name', $event)"
        />
        <n-button
          secondary
          class="action-icon-btn"
          :focusable="false"
          :disabled="!workspaceId"
          @click="$emit('capture-page-snapshot')"
        >
          <template #icon><n-icon><ScanOutline /></n-icon></template>
        </n-button>
        <n-button
          secondary
          class="action-icon-btn"
          :focusable="false"
          :disabled="!workspaceId || downloading"
          :loading="downloading"
          @click="$emit('extract-and-download')"
        >
          <template #icon><n-icon><CloudDownloadOutline /></n-icon></template>
        </n-button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { LayersOutline, ScanOutline, CloudDownloadOutline } from '@vicons/ionicons5'

defineProps<{
  saveName: string
  workspaceId: string
  downloading: boolean
}>()

defineEmits<{
  (e: 'update:save-name', value: string): void
  (e: 'capture-page-snapshot'): void
  (e: 'extract-and-download'): void
}>()
</script>

<style scoped>
.icon-download {
  background-color: #70c0e820;
  color: #70c0e8;
}
</style>