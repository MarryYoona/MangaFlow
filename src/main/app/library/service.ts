import fs from 'fs-extra'
import { basename, join } from 'node:path'
import { naturalSort } from '../../utils/fsHelpers'
import type { MangaChapter, MangaInfo } from './types'
import { toSafeFileUrl } from '../../infra/url/safeFileUrl'
import { isImageName } from '../../infra/fs/imageTypes'

const getFirstImageInDir = async (dir: string): Promise<string | null> => {
  let names: string[]
  try {
    names = await fs.readdir(dir)
  } catch {
    return null
  }

  const imgs = naturalSort(names.filter(isImageName))
  if (imgs.length === 0) return null
  return join(dir, imgs[0])
}

export const getMangaInfo = async (mangaPath: string): Promise<MangaInfo | null> => {
  let names: string[]
  try {
    names = await fs.readdir(mangaPath)
  } catch {
    return null
  }

  const folderName = basename(mangaPath)
  const chapterDirNames: string[] = []
  const directImageNames: string[] = []

  for (const name of names) {
    const fullPath = join(mangaPath, name)
    try {
      const st = await fs.stat(fullPath)
      if (st.isDirectory()) chapterDirNames.push(name)
      else if (st.isFile() && isImageName(name)) directImageNames.push(name)
    } catch {
    }
  }

  if (chapterDirNames.length > 0) {
    const sortedChapters = naturalSort(chapterDirNames)
    const chapters: MangaChapter[] = sortedChapters.map((name) => ({
      name,
      path: join(mangaPath, name),
      isDirectory: true,
      isMangaFolder: false
    }))

    let cover: string | null = null
    const firstChapter = chapters[0]
    if (firstChapter) {
      const firstImg = await getFirstImageInDir(firstChapter.path)
      if (firstImg) cover = toSafeFileUrl(firstImg)
    }

    return {
      name: folderName,
      cover,
      chapters,
      totalChapters: chapters.length
    }
  }

  if (directImageNames.length > 0) {
    const sortedImages = naturalSort(directImageNames)
    const coverPath = join(mangaPath, sortedImages[0])

    return {
      name: folderName,
      cover: toSafeFileUrl(coverPath),
      chapters: [
        {
          name: '正文',
          path: mangaPath,
          isDirectory: true,
          isMangaFolder: false
        }
      ],
      totalChapters: 1
    }
  }

  return {
    name: folderName,
    cover: null,
    chapters: [],
    totalChapters: 0
  }
}