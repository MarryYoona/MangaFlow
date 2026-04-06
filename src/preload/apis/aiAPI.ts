import { ipcRenderer } from 'electron'
import type { IpcAiContracts } from '../../shared'
import { IPC_AI } from '../../shared'

export const aiAPI = {
  translate: (...args: IpcAiContracts['translate']['req']) =>
    ipcRenderer.invoke(IPC_AI.translate, ...args) as Promise<IpcAiContracts['translate']['res']>
}