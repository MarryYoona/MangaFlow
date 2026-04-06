import { ipcMain } from 'electron'
import { IPC_AI } from '../../shared'
import { translateText } from '../app/ai/service'

let registered = false

export const registerAiIpc = (): void => {
  if (registered) return
  registered = true

  ipcMain.handle(IPC_AI.translate, async (_, req) => translateText(req))
}