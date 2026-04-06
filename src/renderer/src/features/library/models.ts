export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  isMangaFolder?: boolean
  createdAt?: number
  cover?: string
}

export interface MangaChapter {
  name: string
  path: string
}

export interface MangaInfo {
  name: string
  cover?: string
  totalChapters: number
  chapters: MangaChapter[]
}