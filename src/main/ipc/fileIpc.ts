import { app, dialog, ipcMain, shell } from 'electron'
import fs from 'fs-extra'
import { IPC_FILE, type IpcFileContracts } from '../../shared'
import { deepSearchDirs, readDirEntries } from '../infra/fs/dirScan'
import { createFolder, deleteEntries, pasteEntries, renameEntry } from '../infra/fs/fileOps'

let registered = false

export const registerFileIpc = (): void => {
  if (registered) return
  registered = true

  ipcMain.handle(IPC_FILE.getDefaultPath, () => app.getPath('pictures'))

  ipcMain.handle(IPC_FILE.readDir, async (_, ...args: IpcFileContracts['readDir']['req']) =>
    readDirEntries(args[0])
  )

  ipcMain.handle(IPC_FILE.deepSearch, async (_, ...args: IpcFileContracts['deepSearch']['req']) =>
    deepSearchDirs(args[0], args[1])
  )

  ipcMain.handle(
    IPC_FILE.createFolder,
    async (_, ...args: IpcFileContracts['createFolder']['req']) => createFolder(args[0])
  )

  ipcMain.handle(IPC_FILE.rename, async (_, ...args: IpcFileContracts['rename']['req']) =>
    renameEntry(args[0], args[1])
  )

  ipcMain.handle(IPC_FILE.delete, async (_, ...args: IpcFileContracts['delete']['req']) =>
    deleteEntries(args[0])
  )

  ipcMain.handle(IPC_FILE.paste, async (_, ...args: IpcFileContracts['paste']['req']) =>
    pasteEntries(args[0])
  )

  ipcMain.handle(IPC_FILE.open, async (_, ...args: IpcFileContracts['open']['req']) =>
    shell.openPath(args[0])
  )

  ipcMain.handle(IPC_FILE.exists, async (_, ...args: IpcFileContracts['exists']['req']) =>
    fs.pathExists(args[0])
  )

  const defaultDirectoryDialogPath = app.getPath('pictures')
  const defaultScriptFileDialogPath = app.getPath('documents')

  ipcMain.handle(IPC_FILE.selectDirectory, async () => {
    const result = await dialog.showOpenDialog({
      defaultPath: defaultDirectoryDialogPath,
      properties: ['openDirectory']
    })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })

  ipcMain.handle(IPC_FILE.selectFile, async (_, ...args: IpcFileContracts['selectFile']['req']) => {
    const options = args[0]
    const properties: Array<'openFile' | 'multiSelections'> = ['openFile']
    if (options?.multiSelections) properties.push('multiSelections')

    const result = await dialog.showOpenDialog({
      title: options?.title,
      filters: options?.filters,
      defaultPath: defaultScriptFileDialogPath,
      properties
    })

    if (result.canceled || result.filePaths.length === 0) return null
    return options?.multiSelections ? result.filePaths : result.filePaths[0]
  })
}