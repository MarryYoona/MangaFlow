import type {
  TranslationSettings,
  TranslationProviderHealth,
  TranslationCacheStats,
  TranslationClearCacheTarget,
  TranslationProviderKind,
  TranslationProviderTestResult,
  TranslationPageRequest,
  TranslationPageResult
} from '../../types'

export interface IpcTranslationContracts {
  openWorkbench: {
    req: []
    res: boolean
  }
  closeWorkbench: {
    req: []
    res: boolean
  }
  getSettings: {
    req: []
    res: TranslationSettings
  }
  updateSettings: {
    req: [patch: Partial<TranslationSettings>]
    res: TranslationSettings
  }
  listProviderHealth: {
    req: []
    res: TranslationProviderHealth[]
  }
  getCacheStats: {
    req: []
    res: TranslationCacheStats
  }
  clearCache: {
    req: [target: TranslationClearCacheTarget]
    res: TranslationCacheStats
  }
  testProvider: {
    req: [kind: TranslationProviderKind, providerId: string]
    res: TranslationProviderTestResult
  }
  translatePage: {
    req: [payload: TranslationPageRequest]
    res: TranslationPageResult
  }
}