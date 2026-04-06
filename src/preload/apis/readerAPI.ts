import { ipcRenderer } from 'electron'
import type { IpcReaderContracts } from '../../shared'
import { IPC_READER } from '../../shared'

export const readerAPI = {
  getChapterImages: (...args: IpcReaderContracts['getChapterImages']['req']) =>
    ipcRenderer.invoke(
      IPC_READER.getChapterImages,
      ...args
    ) as Promise<IpcReaderContracts['getChapterImages']['res']>,
  getPrefs: () =>
    ipcRenderer.invoke(IPC_READER.getPrefs) as Promise<IpcReaderContracts['getPrefs']['res']>,
  setPrefs: (...args: IpcReaderContracts['setPrefs']['req']) =>
    ipcRenderer.invoke(IPC_READER.setPrefs, ...args) as Promise<IpcReaderContracts['setPrefs']['res']>
}