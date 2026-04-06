import type { MangaInfo } from '../../types'

export interface IpcLibraryContracts {
  getMangaInfo: {
    req: [path: string]
    res: MangaInfo
  }
}