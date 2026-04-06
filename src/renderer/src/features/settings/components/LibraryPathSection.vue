<template>
  <section class="setting-group">
    <div class="group-header">
      <div class="title-wrapper w-full">
        <div class="icon-box icon-library">
          <n-icon size="20"><FolderOpenOutline /></n-icon>
        </div>
        <h3 class="group-title">本地库路径</h3>
        <div class="spacer"></div>
        <div class="title-actions">
          <n-button secondary class="action-btn" :focusable="false" @click="$emit('pick')">更改</n-button>
          <n-button secondary class="action-btn" :focusable="false" @click="$emit('clear')">重置</n-button>
        </div>
      </div>
    </div>
    <div class="group-content">
      <div class="input-row">
        <n-input :value="libraryPath" placeholder="未配置" class="custom-input library-path-input" readonly />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { FolderOpenOutline } from '@vicons/ionicons5'

defineProps<{
  libraryPath: string
}>()

defineEmits<{
  (e: 'pick'): void
  (e: 'clear'): void
}>()
</script>

<style scoped>
.icon-library { background-color: #eac28220; color: #eac282; }
</style>