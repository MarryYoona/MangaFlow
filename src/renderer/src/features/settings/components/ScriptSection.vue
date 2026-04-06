<template>
  <section class="setting-group">
    <div class="group-header">
      <div class="title-wrapper w-full">
        <div class="icon-box icon-script">
          <n-icon size="18"><CodeSlashOutline /></n-icon>
        </div>
        <h3 class="group-title">扩展脚本</h3>
        <div class="spacer"></div>
        <div class="title-actions">
          <n-button secondary class="action-btn" :focusable="false" @click="$emit('import-script')">导入</n-button>
        </div>
      </div>
    </div>
    <div ref="scriptsTableRef" class="group-content table-wrapper">
      <div class="data-table">
        <div class="table-header">
          <span class="col-status">状态</span>
          <span class="col-name">名称</span>
          <span class="col-version">版本</span>
          <span class="col-author">作者</span>
          <span class="col-action">操作</span>
          <span class="scrollbar-spacer" aria-hidden="true"></span>
        </div>
        <div ref="scriptsBodyRef" class="table-body">
          <div v-if="scripts.length === 0" class="table-empty">
            <n-icon size="24" color="#444"><DocumentTextOutline /></n-icon>
            <p>无扩展脚本</p>
          </div>
          <div v-for="s in scripts" :key="s.id" class="table-row">
            <div class="col-status">
              <n-switch size="small" :value="s.enabled" @update:value="$emit('toggle-enabled', s.id, $event)" />
            </div>
            <div class="col-name"><span class="cell-text ellipsis">{{ s.name }}</span></div>
            <div class="col-version"><span class="cell-subtext ellipsis">{{ s.version }}</span></div>
            <div class="col-author"><span class="cell-subtext ellipsis">{{ s.author || '-' }}</span></div>
            <div class="col-action">
              <n-button quaternary circle size="small" :focusable="false" @click="$emit('remove-script', s.id)">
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
import { CodeSlashOutline, DocumentTextOutline, TrashOutline } from '@vicons/ionicons5'
import type { ScriptMeta } from '../models'

defineProps<{
  scripts: ScriptMeta[]
}>()

defineEmits<{
  (e: 'import-script'): void
  (e: 'remove-script', id: string): void
  (e: 'toggle-enabled', id: string, enabled: boolean): void
}>()

const scriptsBodyRef = ref<HTMLElement | null>(null)
const scriptsTableRef = ref<HTMLElement | null>(null)

const getBodyEl = () => scriptsBodyRef.value
const getWrapEl = () => scriptsTableRef.value
const scrollTop = () => scriptsBodyRef.value?.scrollTo({ top: 0 })

defineExpose({
  getBodyEl,
  getWrapEl,
  scrollTop
})
</script>

<style scoped>
.icon-script { background-color: #c678dd20; color: #c678dd; }
</style>