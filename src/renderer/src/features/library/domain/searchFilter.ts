import type { FileEntry } from '../models'
import { normalizePath, isSubPath } from '../../../shared/utils/path'

export const filterSearchResults = (list: FileEntry[], sep: string): FileEntry[] => {
  const mangaRoots = list
    .filter((i) => i.isDirectory && i.isMangaFolder)
    .map((i) => normalizePath(i.path, sep))

  return list.filter((item) => {
    if (!item.isDirectory) return false
    const p = normalizePath(item.path, sep)
    if (item.isMangaFolder) return true
    for (const mr of mangaRoots) {
      if (isSubPath(p, mr, sep)) return false
    }
    return true
  })
}