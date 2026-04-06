import { ipcRenderer } from 'electron'
import { IPC_LIBRARY, type IpcLibraryContracts } from '../../shared'

export const libraryAPI = {
  getMangaInfo: (...args: IpcLibraryContracts['getMangaInfo']['req']) =>
    ipcRenderer.invoke(IPC_LIBRARY.getMangaInfo, ...args) as Promise<IpcLibraryContracts['getMangaInfo']['res']>
}