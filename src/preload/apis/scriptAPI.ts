import { ipcRenderer } from 'electron'
import type { IpcScriptContracts } from '../../shared'
import { IPC_SCRIPT } from '../../shared'

export const scriptAPI = {
  list: () =>
    ipcRenderer.invoke(IPC_SCRIPT.list) as Promise<IpcScriptContracts['list']['res']>,
  importScript: (...args: IpcScriptContracts['import']['req']) =>
    ipcRenderer.invoke(IPC_SCRIPT.import, ...args) as Promise<IpcScriptContracts['import']['res']>,
  remove: (...args: IpcScriptContracts['remove']['req']) =>
    ipcRenderer.invoke(IPC_SCRIPT.remove, ...args) as Promise<IpcScriptContracts['remove']['res']>,
  toggleEnabled: (...args: IpcScriptContracts['toggleEnabled']['req']) =>
    ipcRenderer.invoke(
      IPC_SCRIPT.toggleEnabled,
      ...args
    ) as Promise<IpcScriptContracts['toggleEnabled']['res']>
}