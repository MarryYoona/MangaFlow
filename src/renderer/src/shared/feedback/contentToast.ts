import { reactive } from 'vue'

export type ContentToastType = 'success' | 'error' | 'warning' | 'info'

export interface ContentToastItem {
  id: number
  type: ContentToastType
  text: string
}

const state = reactive<{
  items: ContentToastItem[]
}>({
  items: []
})

let seed = 0

const pushToast = (type: ContentToastType, text: string, duration = 2200) => {
  const id = ++seed
  state.items.push({ id, type, text })

  window.setTimeout(() => {
    const index = state.items.findIndex((item) => item.id === id)
    if (index !== -1) {
      state.items.splice(index, 1)
    }
  }, duration)
}

export const useContentToastState = () => state

export const useContentToast = () => {
  return {
    success(text: string, duration?: number) {
      pushToast('success', text, duration)
    },
    error(text: string, duration?: number) {
      pushToast('error', text, duration)
    },
    warning(text: string, duration?: number) {
      pushToast('warning', text, duration)
    },
    info(text: string, duration?: number) {
      pushToast('info', text, duration)
    }
  }
}