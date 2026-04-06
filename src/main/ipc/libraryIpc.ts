import { ipcMain } from 'electron'
import { IPC_LIBRARY, type IpcLibraryContracts } from '../../shared'
import { getMangaInfo } from '../app/library/service'

let registered = false

export const registerLibraryIpc = (): void => {
  if (registered) return
  registered = true

  ipcMain.handle(
    IPC_LIBRARY.getMangaInfo,
    async (_, ...args: IpcLibraryContracts['getMangaInfo']['req']) => getMangaInfo(args[0])
  )
}