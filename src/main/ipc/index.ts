import { registerFileIpc } from './fileIpc'
import { registerLibraryIpc } from './libraryIpc'
import { registerReaderIpc } from './readerIpc'
import { registerWindowIpc } from './windowIpc'
import { registerSettingsIpc } from './settingsIpc'
import { registerScriptIpc } from './scriptIpc'
import { registerSearchIpc } from './searchIpc'
import { registerAiIpc } from './aiIpc'
import { registerTranslationIpc } from './translationIpc'
import { setMainWindow } from './mainWindowRef'

let registered = false

export const registerIpc = (): void => {
  if (registered) return
  registered = true

  registerFileIpc()
  registerLibraryIpc()
  registerReaderIpc()
  registerWindowIpc()
  registerSettingsIpc()
  registerScriptIpc()
  registerSearchIpc()
  registerAiIpc()
  registerTranslationIpc()
}

export { setMainWindow }