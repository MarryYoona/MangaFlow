<template>
  <section class="setting-group">
    <div class="group-header">
      <div class="title-wrapper w-full">
        <div class="icon-box icon-cors">
          <n-icon size="18"><ShieldCheckmarkOutline /></n-icon>
        </div>
        <h3 class="group-title">CORS白名单</h3>
        <div class="spacer"></div>
        <div class="title-actions">
          <n-button secondary class="action-btn" :focusable="false" @click="$emit('add-origin')">添加</n-button>
        </div>
      </div>
    </div>
    <div class="group-content">
      <div class="cors-input-wrapper">
        <n-input
          :value="newOrigin"
          class="custom-input flex-fill"
          @update:value="$emit('update:new-origin', $event)"
          @keyup.enter="$emit('add-origin')"
        />
      </div>
      <div ref="corsBodyRef" class="cors-list-container">
        <div v-if="corsOrigins.length === 0" class="cors-empty">
          <n-icon size="22" color="#444"><PlanetOutline /></n-icon>
          <span>尚未配置任何源</span>
        </div>
        <div class="cors-list" v-else>
          <div v-for="(origin, index) in corsOrigins" :key="origin + index" class="cors-item">
            <div class="cors-item-content">
              <n-icon size="16" color="#555"><LinkOutline /></n-icon>
              <span class="cors-text">{{ origin }}</span>
            </div>
            <div class="cors-actions">
              <n-button
                quaternary
                circle
                size="small"
                :focusable="false"
                class="cors-delete-btn"
                @click="$emit('remove-origin', index)"
              >
                <template #icon><n-icon size="18" color="#e88080"><TrashOutline /></n-icon></template>
              </n-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { LinkOutline, PlanetOutline, ShieldCheckmarkOutline, TrashOutline } from '@vicons/ionicons5'

defineProps<{
  newOrigin: string
  corsOrigins: string[]
}>()

defineEmits<{
  (e: 'update:new-origin', value: string): void
  (e: 'add-origin'): void
  (e: 'remove-origin', index: number): void
}>()

const corsBodyRef = ref<HTMLElement | null>(null)

const getBodyEl = () => corsBodyRef.value
const scrollTop = () => corsBodyRef.value?.scrollTo({ top: 0 })

defineExpose({
  getBodyEl,
  scrollTop
})
</script>

<style scoped>
.icon-cors { background-color: #63e2b720; color: #63e2b7; }
</style>