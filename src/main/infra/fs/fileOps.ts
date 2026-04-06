import fs from 'fs-extra'
import { basename, dirname, join } from 'node:path'
import { getUniquePath } from '../../utils/fsHelpers'
import type { PastePayload } from '../../../shared'

export const createFolder = async (currentPath: string): Promise<string> => {
  let name = '新建文件夹'
  let counter = 1
  let newPath = join(currentPath, name)
  while (await fs.pathExists(newPath)) {
    name = `新建文件夹 (${counter++})`
    newPath = join(currentPath, name)
  }
  await fs.ensureDir(newPath)
  return newPath
}

export const renameEntry = async (oldPath: string, newName: string): Promise<boolean> => {
  try {
    const newPath = join(dirname(oldPath), newName)
    if (oldPath === newPath) return true
    if (await fs.pathExists(newPath)) return false
    await fs.rename(oldPath, newPath)
    return true
  } catch {
    return false
  }
}

export const deleteEntries = async (paths: string[]): Promise<boolean> => {
  try {
    for (const p of paths) await fs.remove(p)
    return true
  } catch {
    return false
  }
}

export const pasteEntries = async (payload: PastePayload): Promise<boolean> => {
  const { operation, sources, destFolder } = payload
  let copiedOrMoved = 0

  for (const src of sources) {
    try {
      if (!(await fs.pathExists(src))) continue

      const rawDest = join(destFolder, basename(src))
      const srcResolved = await fs.realpath(src).catch(() => src)
      const destResolved = await fs.realpath(rawDest).catch(() => rawDest)

      if (operation === 'cut' && srcResolved === destResolved) {
        copiedOrMoved += 1
        continue
      }

      const finalDest = (await fs.pathExists(rawDest)) ? await getUniquePath(rawDest) : rawDest

      if (operation === 'copy') {
        await fs.copy(src, finalDest, { overwrite: false, errorOnExist: false })
      } else {
        try {
          await fs.move(src, finalDest, { overwrite: false })
        } catch {
          await fs.copy(src, finalDest, { overwrite: false, errorOnExist: false })
          await fs.remove(src)
        }
      }

      copiedOrMoved += 1
    } catch {
    }
  }

  return copiedOrMoved > 0
}