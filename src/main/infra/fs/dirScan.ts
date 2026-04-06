import fs from 'fs-extra'
import { join } from 'node:path'
import type { FsEntry } from '../../../shared'
import { isImageName } from './imageTypes'

const hasImagesDirectly = async (dir: string): Promise<boolean> => {
  let names: string[]
  try {
    names = await fs.readdir(dir)
  } catch {
    return false
  }

  for (const name of names) {
    const fullPath = join(dir, name)
    try {
      const stat = await fs.stat(fullPath)
      if (stat.isFile() && isImageName(name)) return true
    } catch {
    }
  }
  return false
}

const mangaFolderCache = new Map<string, boolean>()

const detectMangaFolder = async (dir: string): Promise<boolean> => {
  const cached = mangaFolderCache.get(dir)
  if (cached !== undefined) return cached

  let isManga = false

  if (await hasImagesDirectly(dir)) {
    isManga = true
  } else {
    let names: string[]
    try {
      names = await fs.readdir(dir)
    } catch {
      mangaFolderCache.set(dir, false)
      return false
    }

    for (const name of names) {
      const sub = join(dir, name)
      try {
        const stat = await fs.stat(sub)
        if (!stat.isDirectory()) continue
        if (await hasImagesDirectly(sub)) {
          isManga = true
          break
        }
      } catch {
      }
    }
  }

  mangaFolderCache.set(dir, isManga)
  return isManga
}

export const readDirEntries = async (path: string): Promise<FsEntry[]> => {
  const names = await fs.readdir(path)

  const entries = await Promise.all(
    names.map(async (name) => {
      const fullPath = join(path, name)
      try {
        const stat = await fs.stat(fullPath)
        if (!stat.isDirectory()) return null

        return {
          name,
          path: fullPath,
          isDirectory: true,
          isMangaFolder: await detectMangaFolder(fullPath),
          createdAt: stat.birthtimeMs || stat.ctimeMs
        } as FsEntry
      } catch {
        return null
      }
    })
  )

  return entries
    .filter((e): e is FsEntry => e !== null)
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
}

export const deepSearchDirs = async (basePath: string, query: string): Promise<FsEntry[]> => {
  const result: FsEntry[] = []
  const lower = query.toLowerCase()

  const walk = async (dir: string, insideMangaRoot: boolean): Promise<void> => {
    let names: string[]
    try {
      names = await fs.readdir(dir)
    } catch {
      return
    }

    for (const name of names) {
      const fullPath = join(dir, name)

      let stat
      try {
        stat = await fs.stat(fullPath)
      } catch {
        continue
      }

      if (!stat.isDirectory()) continue

      const isMangaFolder = await detectMangaFolder(fullPath)

      if (!insideMangaRoot && name.toLowerCase().includes(lower)) {
        result.push({
          name,
          path: fullPath,
          isDirectory: true,
          isMangaFolder,
          createdAt: stat.birthtimeMs || stat.ctimeMs
        })
      }

      if (isMangaFolder) continue

      await walk(fullPath, insideMangaRoot || isMangaFolder)
    }
  }

  await walk(basePath, false)

  return result.sort((a, b) => {
    if (a.isMangaFolder !== b.isMangaFolder) return a.isMangaFolder ? -1 : 1
    return a.name.localeCompare(b.name, 'zh-CN')
  })
}