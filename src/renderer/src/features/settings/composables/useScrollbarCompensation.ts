import { onBeforeUnmount, onMounted } from 'vue'

interface UseScrollbarCompensationOptions {
  getBodyEl: () => HTMLElement | null
  getWrapEl: () => HTMLElement | null
  cssVarName?: string
}

export const useScrollbarCompensation = (options: UseScrollbarCompensationOptions) => {
  const cssVarName = options.cssVarName ?? '--sbw'
  let ro: ResizeObserver | null = null

  const measure = () => {
    const body = options.getBodyEl()
    const wrap = options.getWrapEl()
    if (!body || !wrap) return
    const sbw = Math.max(0, body.offsetWidth - body.clientWidth)
    wrap.style.setProperty(cssVarName, `${sbw}px`)
  }

  onMounted(() => {
    measure()
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure())
      const body = options.getBodyEl()
      if (body) ro.observe(body)
    }
    window.addEventListener('resize', measure)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', measure)
    if (ro) ro.disconnect()
    ro = null
  })

  return { measure }
}