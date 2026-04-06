import type { AppSettings, ReaderPrefs } from './types'
import { loadConfig, saveConfig } from '../../infra/runtime/appConfigStore'
import { createDefaultTranslationSettings, normalizeTranslationSettings } from '../translation/config'

const defaultReaderPrefs: ReaderPrefs = {
  readingMode: 'scroll',
  pageMode: 'single',
  turnDirection: 'normal',
  alwaysShowUI: false,
  aiTranslate: false,
  zoom: 50
}

const normalizePatch = (patch: Partial<AppSettings>): Partial<AppSettings> => {
  const next: Partial<AppSettings> = { ...patch }

  if ('libraryPath' in patch) {
    const p = patch.libraryPath
    next.libraryPath = typeof p === 'string' ? (p.trim() || null) : null
  }

  if (Array.isArray(patch.corsAllowedOrigins)) {
    next.corsAllowedOrigins = patch.corsAllowedOrigins
      .map((s) => String(s).trim())
      .filter(Boolean)
  }

  return next
}

export const getAppSettings = async (): Promise<AppSettings> => {
  const conf = await loadConfig()
  return {
    libraryPath: conf.settings.libraryPath ?? null,
    readerPrefs: {
      ...defaultReaderPrefs,
      ...conf.settings.readerPrefs
    },
    aiProvider: conf.settings.aiProvider,
    translation: normalizeTranslationSettings(conf.settings.translation ?? createDefaultTranslationSettings()),
    corsAllowedOrigins: conf.settings.corsAllowedOrigins ?? []
  }
}

export const updateAppSettings = async (patch: Partial<AppSettings>): Promise<AppSettings> => {
  const conf = await loadConfig()
  const safePatch = normalizePatch(patch)

  conf.settings = {
    ...conf.settings,
    ...safePatch,
    readerPrefs: {
      ...conf.settings.readerPrefs,
      ...(safePatch.readerPrefs ?? {})
    },
    translation: normalizeTranslationSettings({
      ...conf.settings.translation,
      ...(patch.translation ?? {}),
      cache: {
        ...conf.settings.translation?.cache,
        ...(patch.translation?.cache ?? {})
      }
    })
  }

  await saveConfig(conf)

  return {
    libraryPath: conf.settings.libraryPath ?? null,
    readerPrefs: {
      ...defaultReaderPrefs,
      ...conf.settings.readerPrefs
    },
    aiProvider: conf.settings.aiProvider,
    translation: normalizeTranslationSettings(conf.settings.translation),
    corsAllowedOrigins: conf.settings.corsAllowedOrigins ?? []
  }
}