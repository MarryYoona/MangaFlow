import { ipcRenderer } from 'electron'
import { sep } from 'path'
import type { IpcFileContracts, PastePayload } from '../../shared'
import { IPC_FILE } from '../../shared'

export const fileAPI = {
  getDefaultPath: () =>
    ipcRenderer.invoke(IPC_FILE.getDefaultPath) as Promise<IpcFileContracts['getDefaultPath']['res']>,
  readDir: (...args: IpcFileContracts['readDir']['req']) =>
    ipcRenderer.invoke(IPC_FILE.readDir, ...args) as Promise<IpcFileContracts['readDir']['res']>,
  deepSearch: (...args: IpcFileContracts['deepSearch']['req']) =>
    ipcRenderer.invoke(IPC_FILE.deepSearch, ...args) as Promise<IpcFileContracts['deepSearch']['res']>,

  openPath: (...args: IpcFileContracts['open']['req']) =>
    ipcRenderer.invoke(IPC_FILE.open, ...args) as Promise<IpcFileContracts['open']['res']>,
  createFolder: (...args: IpcFileContracts['createFolder']['req']) =>
    ipcRenderer.invoke(IPC_FILE.createFolder, ...args) as Promise<IpcFileContracts['createFolder']['res']>,
  rename: (...args: IpcFileContracts['rename']['req']) =>
    ipcRenderer.invoke(IPC_FILE.rename, ...args) as Promise<IpcFileContracts['rename']['res']>,
  deleteItems: (...args: IpcFileContracts['delete']['req']) =>
    ipcRenderer.invoke(IPC_FILE.delete, ...args) as Promise<IpcFileContracts['delete']['res']>,
  pasteItems: (
    operation: PastePayload['operation'],
    sources: PastePayload['sources'],
    destFolder: PastePayload['destFolder']
  ) => {
    const payload: PastePayload = { operation, sources, destFolder }
    return ipcRenderer.invoke(IPC_FILE.paste, payload) as Promise<IpcFileContracts['paste']['res']>
  },
  pathExists: (...args: IpcFileContracts['exists']['req']) =>
    ipcRenderer.invoke(IPC_FILE.exists, ...args) as Promise<IpcFileContracts['exists']['res']>,
  selectDirectory: (...args: IpcFileContracts['selectDirectory']['req']) =>
    ipcRenderer.invoke(IPC_FILE.selectDirectory, ...args) as Promise<IpcFileContracts['selectDirectory']['res']>,
  selectFile: (...args: IpcFileContracts['selectFile']['req']) =>
    ipcRenderer.invoke(IPC_FILE.selectFile, ...args) as Promise<IpcFileContracts['selectFile']['res']>,

  separator: sep
}