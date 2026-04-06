import type { TranslateReq, TranslateRes } from './types'
import { translateWithActiveLlm } from '../translation/service'

export const translateText = async (req: TranslateReq): Promise<TranslateRes> => {
  return translateWithActiveLlm(req)
}