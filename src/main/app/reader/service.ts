import fs from 'fs-extra'
import { join } from 'node:path'
import { naturalSort } from '../../utils/fsHelpers'
import type { ReaderImage, ReaderPrefs } from './types'
import { toSafeFileUrl } from '../../infra/url/safeFileUrl'
import { isImageName } from '../../infra/fs/imageTypes'
import { getAppSettings, updateAppSettings } from '../settings/service'

export const getChapterImages = async (chapterPath: string): Promise<ReaderImage[]> => {
  let names: string[]
  try {
    names = await fs.readdir(chapterPath)
  } catch {
    return []
  }

  const imageNames: string[] = []
  for (const name of names) {
    const fullPath = join(chapterPath, name)
    try {
      const st = await fs.stat(fullPath)
      if (st.isFile() && isImageName(name)) imageNames.push(name)
    } catch {
    }
  }

  const sorted = naturalSort(imageNames)
  return sorted.map((name) => {
    const fullPath = join(chapterPath, name)
    return {
      name,
      path: fullPath,
      dataUrl: toSafeFileUrl(fullPath)
    }
  })
}

export const getReaderPrefs = async (): Promise<ReaderPrefs> => {
  const settings = await getAppSettings()
  return settings.readerPrefs
}

export const setReaderPrefs = async (patch: Partial<ReaderPrefs>): Promise<ReaderPrefs> => {
  const settings = await getAppSettings()
  const next = {
    ...settings.readerPrefs,
    ...patch
  }
  const updated = await updateAppSettings({ readerPrefs: next })
  return updated.readerPrefs
}