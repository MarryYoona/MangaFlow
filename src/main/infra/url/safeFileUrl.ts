import { pathToFileURL } from 'node:url'

export const toSafeFileUrl = (absPath: string): string => {
  const fileUrl = pathToFileURL(absPath).href
  return `safe-file:///${encodeURIComponent(fileUrl)}`
}