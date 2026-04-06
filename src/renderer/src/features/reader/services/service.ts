import type { ReaderImage, ReaderPrefs } from '../models'

export const readerService = {
  getChapterImages: (chapterPath: string) =>
    window.readerAPI.getChapterImages(chapterPath) as Promise<ReaderImage[]>,
  getPrefs: () => window.readerAPI.getPrefs() as Promise<ReaderPrefs>,
  setPrefs: (prefs: ReaderPrefs) => window.readerAPI.setPrefs(prefs)
}