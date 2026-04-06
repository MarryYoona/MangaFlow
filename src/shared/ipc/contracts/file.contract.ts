import type { FsEntry, PastePayload } from '../../types'

export interface SelectFileOptions {
  title?: string
  filters?: Array<{
    name: string
    extensions: string[]
  }>
  multiSelections?: boolean
}

export interface IpcFileContracts {
  getDefaultPath: {
    req: []
    res: string
  }
  readDir: {
    req: [path: string]
    res: FsEntry[]
  }
  deepSearch: {
    req: [root: string, keyword: string]
    res: FsEntry[]
  }
  open: {
    req: [path: string]
    res: string
  }
  createFolder: {
    req: [parentPath: string]
    res: string
  }
  rename: {
    req: [oldPath: string, newName: string]
    res: boolean
  }
  delete: {
    req: [paths: string[]]
    res: boolean
  }
  paste: {
    req: [payload: PastePayload]
    res: boolean
  }
  exists: {
    req: [path: string]
    res: boolean
  }
  selectDirectory: {
    req: []
    res: string | null
  }
  selectFile: {
    req: [options?: SelectFileOptions]
    res: string | string[] | null
  }
}