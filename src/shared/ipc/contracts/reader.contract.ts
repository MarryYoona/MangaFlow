import type { ReaderImage, ReaderPrefs } from '../../types'

export interface IpcReaderContracts {
  getChapterImages: {
    req: [chapterPath: string]
    res: ReaderImage[]
  }
  getPrefs: {
    req: []
    res: ReaderPrefs
  }
  setPrefs: {
    req: [patch: Partial<ReaderPrefs>]
    res: ReaderPrefs
  }
}