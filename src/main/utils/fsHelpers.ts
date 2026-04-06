import fs from 'fs-extra'
import { basename, dirname, extname, join } from 'node:path'

export const getUniquePath = async (destPath: string): Promise<string> => {
  if (!(await fs.pathExists(destPath))) return destPath
  const ext = extname(destPath)
  const base = basename(destPath, ext)
  const dir = dirname(destPath)
  let counter = 1
  let candidate = join(dir, `${base} - 副本${ext}`)
  while (await fs.pathExists(candidate)) {
    counter += 1
    candidate = join(dir, `${base} - 副本 (${counter})${ext}`)
  }
  return candidate
}

export const naturalSort = (list: string[]): string[] => {
  const collator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' })
  return [...list].sort((a, b) => collator.compare(a, b))
}