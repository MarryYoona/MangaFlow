import type {
  TranslationCacheStats,
  TranslationPageRequest,
  TranslationPageResult,
  TranslationProviderHealth,
  TranslationProviderKind,
  TranslationProviderTestResult,
  TranslationSettings
} from '../models'

export const translationService = {
  closeWorkbench: () => window.translationAPI.closeWorkbench(),
  getSettings: () => window.translationAPI.getSettings() as Promise<TranslationSettings>,
  updateSettings: (patch: Partial<TranslationSettings>) =>
    window.translationAPI.updateSettings(patch) as Promise<TranslationSettings>,
  listProviderHealth: () =>
    window.translationAPI.listProviderHealth() as Promise<TranslationProviderHealth[]>,
  getCacheStats: () => window.translationAPI.getCacheStats() as Promise<TranslationCacheStats>,
  clearCache: (target: 'ocr' | 'translation' | 'all') =>
    window.translationAPI.clearCache(target) as Promise<TranslationCacheStats>,
  testProvider: (kind: TranslationProviderKind, providerId: string) =>
    window.translationAPI.testProvider(kind, providerId) as Promise<TranslationProviderTestResult>,
  translatePage: (payload: TranslationPageRequest) =>
    window.translationAPI.translatePage(payload) as Promise<TranslationPageResult>
}