import fs from 'fs-extra'
import { join } from 'path'
import type { TranslationCacheBucketStats, TranslationCacheStats } from '../../../shared'

const statDirectory = async (dirPath: string): Promise<TranslationCacheBucketStats> => {
  if (!(await fs.pathExists(dirPath))) {
    return { path: dirPath, files: 0, bytes: 0 }
  }

  let files = 0
  let bytes = 0

  const walk = async (current: string): Promise<void> => {
    const entries = await fs.readdir(current)
    for (const name of entries) {
      const fullPath = join(current, name)
      const stat = await fs.stat(fullPath)
      if (stat.isDirectory()) {
        await walk(fullPath)
      } else if (stat.isFile()) {
        files += 1
        bytes += stat.size
      }
    }
  }

  await walk(dirPath)
  return { path: dirPath, files, bytes }
}

export const getCacheStatsByDirs = async (
  ocrDir: string,
  translationDir: string
): Promise<TranslationCacheStats> => {
  await fs.ensureDir(ocrDir)
  await fs.ensureDir(translationDir)

  const [ocr, translation] = await Promise.all([
    statDirectory(ocrDir),
    statDirectory(translationDir)
  ])

  return {
    ocr,
    translation,
    totalFiles: ocr.files + translation.files,
    totalBytes: ocr.bytes + translation.bytes
  }
}

export const clearCacheByDirs = async (
  target: 'ocr' | 'translation' | 'all',
  ocrDir: string,
  translationDir: string
): Promise<void> => {
  if (target === 'ocr' || target === 'all') {
    await fs.emptyDir(ocrDir)
  }

  if (target === 'translation' || target === 'all') {
    await fs.emptyDir(translationDir)
  }
}