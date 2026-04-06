import { app } from 'electron'
import fs from 'fs-extra'
import { join } from 'path'
import type { AppSettings, ReaderPrefs, ScriptMeta } from '../../../shared'
import { createDefaultTranslationSettings, normalizeTranslationSettings } from '../../app/translation/config'

export interface AppConfigData {
  settings: AppSettings & {
    libraryMapping?: {
      id?: string
      name?: string
      path?: string
    } | null
  }
  scripts: ScriptMeta[]
}

const defaultReaderPrefs: ReaderPrefs = {
  readingMode: 'scroll',
  pageMode: 'single',
  turnDirection: 'normal',
  alwaysShowUI: false,
  aiTranslate: false,
  zoom: 50
}

const defaultConfig = (): AppConfigData => ({
  settings: {
    libraryPath: null,
    readerPrefs: defaultReaderPrefs,
    aiProvider: '',
    translation: createDefaultTranslationSettings(),
    corsAllowedOrigins: []
  },
  scripts: []
})

const getConfigPath = (): string => join(app.getPath('userData'), 'app-config.json')

let cache: AppConfigData | null = null

const normalizeConfig = (raw: Partial<AppConfigData> | null | undefined): AppConfigData => {
  const base = defaultConfig()
  if (!raw) return base

  const rawSettings = raw.settings ?? {}

  let libraryPath = base.settings.libraryPath
  if (typeof (rawSettings as any).libraryPath === 'string') {
    const trimmed = (rawSettings as any).libraryPath.trim()
    libraryPath = trimmed || null
  } else if ((rawSettings as any).libraryPath === null) {
    libraryPath = null
  } else {
    const legacyPath = (rawSettings as any).libraryMapping?.path
    if (typeof legacyPath === 'string' && legacyPath.trim()) {
      libraryPath = legacyPath.trim()
    }
  }

  return {
    settings: {
      libraryPath,
      readerPrefs: {
        ...base.settings.readerPrefs,
        ...(rawSettings as any).readerPrefs
      },
      aiProvider: (rawSettings as any).aiProvider ?? base.settings.aiProvider,
      translation: normalizeTranslationSettings((rawSettings as any).translation),
      corsAllowedOrigins: Array.isArray((rawSettings as any).corsAllowedOrigins)
        ? (rawSettings as any).corsAllowedOrigins.filter(Boolean)
        : base.settings.corsAllowedOrigins
    },
    scripts: Array.isArray(raw.scripts)
      ? raw.scripts.map((s) => ({
          id: s.id,
          name: s.name,
          version: s.version,
          author: s.author,
          enabled: !!s.enabled,
          filePath: typeof (s as any).filePath === 'string' ? (s as any).filePath : '',
          match: Array.isArray((s as any).match) ? (s as any).match.filter(Boolean) : [],
          engineVersion: 1 as const
        }))
      : []
  }
}

export const loadConfig = async (): Promise<AppConfigData> => {
  if (cache) return cache

  const filePath = getConfigPath()
  const exists = await fs.pathExists(filePath)
  if (!exists) {
    cache = defaultConfig()
    await fs.outputJson(filePath, cache, { spaces: 2 })
    return cache
  }

  const raw = await fs.readJson(filePath)
  cache = normalizeConfig(raw)
  await fs.outputJson(filePath, cache, { spaces: 2 })
  return cache
}

export const saveConfig = async (next: AppConfigData): Promise<void> => {
  cache = normalizeConfig(next)

  const clean: AppConfigData = {
    settings: {
      libraryPath: cache.settings.libraryPath ?? null,
      readerPrefs: cache.settings.readerPrefs,
      aiProvider: cache.settings.aiProvider,
      translation: cache.settings.translation,
      corsAllowedOrigins: cache.settings.corsAllowedOrigins
    },
    scripts: cache.scripts
  }

  await fs.outputJson(getConfigPath(), clean, { spaces: 2 })
}