<template>
  <section class="setting-group log-section-root">
    <div class="group-header">
      <div class="title-wrapper simple-title w-full">
        <div class="title-left">
          <div class="icon-box icon-log">
            <n-icon size="18"><TerminalOutline /></n-icon>
          </div>
          <h3 class="group-title">终端日志</h3>
        </div>
      </div>
    </div>

    <div class="group-content log-group-content">
      <div
        ref="logBodyRef"
        class="log-container"
        :style="{ '--log-line-height': `${lineHeight}px` }"
      >
        <pre>{{ status }}</pre>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { TerminalOutline } from '@vicons/ionicons5'

const props = defineProps<{
  status: string
}>()

const TARGET_LINES = 30
const SAFE_GAP = 2

const logBodyRef = ref<HTMLElement | null>(null)
const lineHeight = ref(18)

let observer: ResizeObserver | null = null

const updateLineHeight = () => {
  const el = logBodyRef.value
  if (!el) return

  const style = getComputedStyle(el)
  const paddingTop = parseFloat(style.paddingTop || '0')
  const paddingBottom = parseFloat(style.paddingBottom || '0')
  const contentHeight = el.clientHeight - paddingTop - paddingBottom

  if (contentHeight <= 0) return

  lineHeight.value = Math.max(1, (contentHeight - SAFE_GAP) / TARGET_LINES)
}

onMounted(async () => {
  await nextTick()
  updateLineHeight()

  if (logBodyRef.value) {
    observer = new ResizeObserver(() => {
      updateLineHeight()
    })
    observer.observe(logBodyRef.value)
  }
})

watch(
  () => props.status,
  async () => {
    await nextTick()
    updateLineHeight()
  }
)

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})

const getBodyEl = () => logBodyRef.value

const scrollTop = () => {
  logBodyRef.value?.scrollTo({
    top: 0,
    behavior: 'auto'
  })
}

defineExpose({
  getBodyEl,
  scrollTop
})
</script>

<style scoped>
.log-section-root {
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.log-group-content {
  flex: 1;
  min-height: 0;
}

.log-container {
  flex: 1;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 12px;
  box-sizing: border-box;
  background: #111214;
  border: 1px solid #23252b;
  border-radius: 8px;
  overflow-y: scroll;
  overflow-x: hidden;
  scrollbar-width: thin;
  scrollbar-color: #2a2a2f transparent;
}

.log-container::-webkit-scrollbar {
  width: 6px;
}

.log-container::-webkit-scrollbar-track {
  margin: 0;
  background: transparent;
}

.log-container::-webkit-scrollbar-thumb {
  background: #2a2a2f;
  border-radius: 3px;
}

.log-container pre {
  margin: 0;
  font-family: inherit;
  font-size: 12px;
  color: #aaa;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: var(--log-line-height, 18px);
}

.icon-log {
  background-color: #c678dd20;
  color: #c678dd;
}
</style>