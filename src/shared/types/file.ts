export interface FsEntry {
  name: string
  path: string
  isDirectory: boolean
  isMangaFolder: boolean
  createdAt?: number
}

export interface PastePayload {
  operation: 'copy' | 'cut'
  sources: string[]
  destFolder: string
}