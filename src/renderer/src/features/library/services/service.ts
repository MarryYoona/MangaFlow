import type { MangaInfo } from '../models'
import { fileService } from '../../../shared/services/service'

export const libraryService = {
  getMangaInfo: (path: string) =>
    window.libraryAPI.getMangaInfo(path) as Promise<MangaInfo>,
  openPath: (path: string) => fileService.openPath(path)
}