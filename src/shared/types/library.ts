export interface MangaChapter {
  name: string
  path: string
  isDirectory: boolean
  isMangaFolder: boolean
}

export interface MangaInfo {
  name: string
  cover: string | null
  chapters: MangaChapter[]
  totalChapters: number
}