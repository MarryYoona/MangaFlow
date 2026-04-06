export const isValidHost = (host: string): boolean => {
  const h = host.trim().toLowerCase()
  if (!h) return false
  if (h === 'localhost') return true
  if (/^\d+(\.\d+){3}$/.test(h)) return false
  if (!h.includes('.')) return false

  const labels = h.split('.')
  if (labels.some((x) => !x || x.length > 63)) return false
  if (labels.some((x) => x.startsWith('-') || x.endsWith('-'))) return false
  if (labels.some((x) => !/^[a-z0-9-]+$/i.test(x))) return false

  const tld = labels[labels.length - 1]
  if (!/^[a-z]{2,}$/i.test(tld)) return false

  return true
}

export const normalizeHttpUrl = (raw: string): string | null => {
  const v = String(raw || '').trim()
  if (!v) return null

  const withProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(v) ? v : `https://${v}`

  try {
    const u = new URL(withProtocol)
    if (!['http:', 'https:'].includes(u.protocol)) return null
    if (!isValidHost(u.hostname)) return null
    return u.toString()
  } catch {
    return null
  }
}