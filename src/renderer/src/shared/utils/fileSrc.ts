export const toSafeFileSrc = (maybe: string): string => {
  const raw = String(maybe ?? '')
  if (!raw) return ''

  if (raw.startsWith('safe-file:')) {
    const idxEnc = raw.indexOf('file%3A')
    if (idxEnc >= 0) {
      const enc = raw.slice(idxEnc)
      try { return `safe-file://file/${encodeURIComponent(decodeURIComponent(enc))}` }
      catch { return `safe-file://file/${enc}` }
    }

    const idx = raw.indexOf('file:')
    if (idx >= 0) return `safe-file://file/${encodeURIComponent(raw.slice(idx))}`
    return raw
  }

  if (raw.startsWith('file:')) return `safe-file://file/${encodeURIComponent(raw)}`
  return raw
}