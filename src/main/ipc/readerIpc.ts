import { ipcMain } from 'electron'
import { IPC_READER } from '../../shared'
import { getChapterImages, getReaderPrefs, setReaderPrefs } from '../app/reader/service'

let registered = false

export const registerReaderIpc = (): void => {
  if (registered) return
  registered = true

  ipcMain.handle(IPC_READER.getChapterImages, async (_, chapterPath: string) =>
    getChapterImages(chapterPath)
  )
  ipcMain.handle(IPC_READER.getPrefs, async () => getReaderPrefs())
  ipcMain.handle(IPC_READER.setPrefs, async (_, patch) => setReaderPrefs(patch))
}