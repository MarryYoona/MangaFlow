import { contextBridge } from 'electron'
import {
  fileAPI,
  libraryAPI,
  readerAPI,
  windowAPI,
  settingsAPI,
  scriptAPI,
  searchAPI,
  aiAPI,
  translationAPI
} from './apis'

contextBridge.exposeInMainWorld('fileAPI', fileAPI)
contextBridge.exposeInMainWorld('libraryAPI', libraryAPI)
contextBridge.exposeInMainWorld('readerAPI', readerAPI)
contextBridge.exposeInMainWorld('windowAPI', windowAPI)
contextBridge.exposeInMainWorld('settingsAPI', settingsAPI)
contextBridge.exposeInMainWorld('scriptAPI', scriptAPI)
contextBridge.exposeInMainWorld('searchAPI', searchAPI)
contextBridge.exposeInMainWorld('aiAPI', aiAPI)
contextBridge.exposeInMainWorld('translationAPI', translationAPI)