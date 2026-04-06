import type { TranslateReq, TranslateRes } from '../../types'

export interface IpcAiContracts {
  translate: {
    req: [payload: TranslateReq]
    res: TranslateRes
  }
}