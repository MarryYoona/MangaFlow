export type ByteRange = { start: number; end: number }

export const parseRangeHeader = (rangeHeader: string | null, size: number): ByteRange | null => {
  if (!rangeHeader) return null

  const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim())
  if (!m) return null

  const startStr = m[1]
  const endStr = m[2]

  if (startStr === '' && endStr === '') return null

  let start: number
  let end: number

  if (startStr === '') {
    const suffixLen = Number(endStr)
    if (!Number.isFinite(suffixLen) || suffixLen <= 0) return null
    start = Math.max(0, size - suffixLen)
    end = size - 1
  } else {
    start = Number(startStr)
    if (!Number.isFinite(start) || start < 0) return null

    if (endStr === '') {
      end = size - 1
    } else {
      end = Number(endStr)
      if (!Number.isFinite(end) || end < start) return null
      end = Math.min(end, size - 1)
    }
  }

  if (start >= size) return null
  return { start, end }
}