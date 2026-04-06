<template>
  <section class="workspace-webview-root">
    <div ref="wrapperRef" class="webview-wrapper">
      <webview
        ref="wvRef"
        :src="webviewSrc || undefined"
        :preload="preloadUrl || undefined"
        class="wv"
        allowpopups
        @dom-ready="handleDomReady"
        @ipc-message="handleIpcMessage"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import type { SearchWebviewRuntimeMessage } from '../../../../../shared/types/search'

const props = defineProps<{
  webviewSrc: string
  preloadUrl?: string
}>()

const emit = defineEmits<{
  (e: 'runtime-message', payload: SearchWebviewRuntimeMessage): void
}>()

const wvRef = ref<any>(null)
const wrapperRef = ref<HTMLElement | null>(null)
const readyRef = ref(false)

watch(
  () => props.webviewSrc,
  () => {
    readyRef.value = false
  }
)

const handleDomReady = () => {
  readyRef.value = true
}

const handleIpcMessage = (event: any) => {
  try {
    if (event?.channel !== 'mflow:webview-net') return
    const payload = event?.args?.[0]
    if (!payload || typeof payload !== 'object') return
    emit('runtime-message', payload as SearchWebviewRuntimeMessage)
  } catch {
  }
}

const getWebview = () => wvRef.value
const getWrapperEl = () => wrapperRef.value
const isReady = () => readyRef.value

const executeScript = async (code: string) => {
  const wv = wvRef.value
  if (!wv || !readyRef.value) return null
  return await wv.executeJavaScript(String(code), true)
}

const scrollTopLeft = async () => {
  const wv = wvRef.value
  if (!wv || !readyRef.value) return

  try {
    await wv.executeJavaScript(`
      (() => {
        try {
          window.scrollTo(0, 0)

          const scrollingEl =
            document.scrollingElement ||
            document.documentElement ||
            document.body

          if (scrollingEl && typeof scrollingEl.scrollTo === 'function') {
            scrollingEl.scrollTo({ top: 0, left: 0, behavior: 'auto' })
          }

          if (document.documentElement) {
            document.documentElement.scrollTop = 0
            document.documentElement.scrollLeft = 0
          }

          if (document.body) {
            document.body.scrollTop = 0
            document.body.scrollLeft = 0
          }
        } catch (e) {
          window.scrollTo(0, 0)
        }
      })();
    `)
  } catch {
  }
}

defineExpose({
  getWebview,
  getWrapperEl,
  isReady,
  executeScript,
  scrollTopLeft
})
</script>

<style scoped>
.workspace-webview-root {
  flex: 1;
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 0;
  display: flex;
}
</style>